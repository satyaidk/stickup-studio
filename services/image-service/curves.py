"""Generate a common, closed exterior for cut guides and exported SVG paths."""
import cv2
import numpy as np


def border_distance(alpha, scale, pad, smooth):
    # Exact Euclidean distances avoid the directional facets of chamfer masks.
    outside = (alpha < 128).astype('uint8')
    if outside.all():
        outside = (alpha == 0).astype('uint8')
    if not smooth or pad < 2:
        return cv2.distanceTransform(outside, cv2.DIST_L2, cv2.DIST_MASK_PRECISE)

    # Smooth the offset geometry, then rasterize a crisp one-pixel transition.
    # Pad the work area so edges touching the source bounds do not flatten.
    sigma = min(32., pad * .46, max(1.2, scale * .36, min(alpha.shape)*.006))
    margin = int(np.ceil(sigma * 3))
    extended = np.pad(outside, margin, constant_values=1)
    field = cv2.distanceTransform(extended, cv2.DIST_L2, cv2.DIST_MASK_PRECISE)
    # Filter broad offsets at reduced resolution to keep 4K exports practical.
    if sigma > 6:
        small = cv2.resize(field, (field.shape[1]//2, field.shape[0]//2), interpolation=cv2.INTER_AREA)
        small = cv2.GaussianBlur(small, (0, 0), sigma/2)
        field = cv2.resize(small, field.shape[::-1], interpolation=cv2.INTER_CUBIC)
    else:
        field = cv2.GaussianBlur(field, (0, 0), sigma)
    return field[margin:-margin, margin:-margin]


def curves(art, scale, smooth=True):
    alpha = np.asarray(art.getchannel('A'))
    contours, _ = cv2.findContours((alpha >= 128).astype('uint8'), cv2.RETR_EXTERNAL,
                                  cv2.CHAIN_APPROX_SIMPLE)
    for contour in contours:
        if cv2.contourArea(contour) < 4:
            continue
        # Use print units for the fitting tolerance, bounded for tiny features.
        epsilon = min(5., max(.85, scale*.085)) if smooth else .45
        knots = cv2.approxPolyDP(contour, epsilon, True)[:, 0]
        if len(knots) < 3:
            knots = contour[:, 0]
        points = knots.astype(np.float64) + .5
        edges = np.roll(points, -1, axis=0) - points
        lengths = np.linalg.norm(edges, axis=1, keepdims=True)
        unit = edges / np.maximum(lengths, 1e-8)
        previous = np.roll(unit, 1, axis=0)
        tangent = (previous + unit) / 2
        # A true corner has a discontinuous tangent. Preserve it exactly.
        tangent[(previous * unit).sum(axis=1) < .52] = 0
        if not smooth:
            tangent[:] = 0
        handles = tangent * np.minimum(lengths, np.roll(lengths, 1, axis=0)) / 3
        # Limit excursion on long, near-straight spans and at image boundaries.
        handles = np.clip(handles, -5*epsilon, 5*epsilon)
        limit = np.array(art.size) - .5
        first = np.clip(points + handles, .5, limit)
        second = np.clip(points - handles, .5, limit)
        yield (points, first, np.roll(second, -1, axis=0), np.roll(points, -1, axis=0))


def path_data(curve):
    points, first, second, ends = curve
    def xy(p):
        return f'{p[0]:.3f} {p[1]:.3f}'
    parts = ['M' + xy(points[0])]
    for start, a, b, end in zip(points, first, second, ends):
        if np.array_equal(start, a) and np.array_equal(end, b):
            parts.append('L' + xy(end))
        else:
            parts.append(f'C{xy(a)} {xy(b)} {xy(end)}')
    return ' '.join(parts) + ' Z'


def preview_paths(art, scale, smooth):
    # Draw the same cubic segments with subpixel coordinates in OpenCV.
    t = np.linspace(0, 1, 12, endpoint=False)[None, :, None]
    u = 1-t
    result = []
    for curve in curves(art, scale, smooth):
        a, b, c, d = (p[:, None, :] for p in curve)
        samples = u**3*a + 3*u*u*t*b + 3*u*t*t*c + t**3*d
        result.append(np.rint((samples.reshape(-1, 1, 2)-.5)*16).astype(np.int32))
    return result
