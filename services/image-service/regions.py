"""Detect separate designs in normalized source coordinates."""
import cv2
from curves import curves, path_data
import numpy as np
from PIL import Image


def scan_mask(rgba, mode):
    """Estimate a gently changing paper color without expanding the artwork."""
    h, w = rgba.shape[:2]
    alpha = rgba[:, :, 3]
    if np.mean(alpha < 16) > .02:
        return (alpha > 5).astype(np.uint8)
    rgb = np.ascontiguousarray(rgba[:, :, :3])
    # Fit the border in small strips. Median samples reject sparse ink, and
    # refitting with inliers keeps a design touching one edge from tinting paper.
    points, colors = [], []
    for strip, horizontal, side in ((rgb[0], True, 0), (rgb[-1], True, 1),
                                    (rgb[:, 0], False, 0), (rgb[:, -1], False, 1)):
        for k, part in enumerate(np.array_split(strip, min(32, len(strip)))):
            t = (k + .5) / min(32, len(strip))
            points.append([1, t, side] if horizontal else [1, side, t])
            colors.append(np.median(part, axis=0))
    coords, samples = np.asarray(points), np.asarray(colors)
    keep = np.ones(len(samples), bool)
    for _ in range(3):
        fit = np.linalg.lstsq(coords[keep], samples[keep], rcond=None)[0]
        error = np.abs(samples - coords @ fit).max(axis=1)
        keep = error <= max(5, np.median(error)*2.5)
    if np.ptp(coords @ fit, axis=0).max() > 85:
        fit[:] = [np.median(samples, axis=0), np.zeros(3), np.zeros(3)]
    # Bound intermediate memory for full-resolution scans.
    delta = np.zeros((h, w), np.uint8)
    xs = np.linspace(0, 1, w, dtype=np.float32)
    ys = np.linspace(0, 1, h, dtype=np.float32)
    for channel, (base, dx, dy) in enumerate(fit.T):
        paper = np.clip((base + dx*xs)[None, :] + (dy*ys)[:, None], 0, 255)
        cv2.max(delta, cv2.absdiff(rgb[:, :, channel], np.rint(paper).astype(np.uint8)), dst=delta)
    edge = np.concatenate((delta[0], delta[-1], delta[:, 0], delta[:, -1]))
    noise = np.median(edge)
    threshold = min(42, max(9 if mode == 'detail' else 16, noise * 3 + 4))
    return ((delta > threshold) & (alpha > 5)).astype(np.uint8)


def split_bridge(contour, max_pieces=2):
    """Partition the original pixels when erosion finds substantial cores."""
    x, y, w, h = cv2.boundingRect(contour)
    if min(w, h) < 16:
        return [contour]
    radius = max(2, min(16, round(min(w, h)*.05)))
    area = np.zeros((h, w), np.uint8)
    cv2.drawContours(area, [contour], -1, 1, cv2.FILLED, offset=(-x, -y))
    core = cv2.erode(area, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2*radius+1,)*2),
                     borderType=cv2.BORDER_CONSTANT, borderValue=0)
    count, labels, stats, _ = cv2.connectedComponentsWithStats(core)
    if not 2 <= count - 1 <= max_pieces or min(stats[1:, cv2.CC_STAT_AREA]) < .12*area.sum():
        return [contour]
    del labels
    _, nearest = cv2.distanceTransformWithLabels(1-core, cv2.DIST_L2, 5, labelType=cv2.DIST_LABEL_CCOMP)
    pieces = []
    for label in range(1, count):
        part = ((nearest == label) & (area > 0)).astype(np.uint8)
        shapes, _ = cv2.findContours(part, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE, offset=(x,y))
        if len(shapes) != 1:
            return [contour]
        pieces.extend(shapes)
    return pieces


def regions(image, mode='auto'):
    if mode == 'legacy':
        return legacy_regions(image)
    rgba = np.asarray(image)
    h, w = rgba.shape[:2]
    mask = scan_mask(rgba, mode)
    radius = max(1, round(min(w, h)/160))
    if mode == 'group':
        kernel = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2*radius+1,)*2)
        mask = cv2.morphologyEx(mask, cv2.MORPH_CLOSE, kernel)
    # Keep narrow gutters intact by default. Only fill exterior contours,
    # retaining printed white areas and the source's own transparent holes.
    contours, _ = cv2.findContours(mask, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
    minimum = max(6, w*h*(.000012 if mode == 'detail' else .000055))
    # Some printable templates have a thin rectangular frame enclosing all
    # artwork. Remove only the frame component, never a full-bleed photograph.
    for contour in contours:
        x, y, cw, ch = cv2.boundingRect(contour)
        if cw < .90*w or ch < .90*h or cv2.contourArea(contour) < .94*cw*ch:
            continue
        candidate = mask.copy()
        seed = tuple(map(int, contour[0, 0]))
        removed, _, _, _ = cv2.floodFill(candidate, None, seed, 0)
        if removed > .08*w*h:
            continue
        inner, _ = cv2.findContours(candidate, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
        if sum(cv2.contourArea(c) >= minimum for c in inner) >= 2:
            mask, contours = candidate, inner
            break
    if mode == 'separate':
        # A corner contact alone should not fuse two printed designs.
        count, labels, stats, _ = cv2.connectedComponentsWithStats(mask, connectivity=4)
        contours = []
        for index in sorted(range(1, count), key=lambda i: -int(stats[i, 4]))[:200]:
            x, y, width, height, area = map(int, stats[index])
            if area < minimum:
                break
            part = (labels[y:y+height, x:x+width] == index).astype(np.uint8)
            shape, _ = cv2.findContours(part, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE, offset=(x, y))
            contours.extend(shape)
    parts = sorted((c for c in contours if cv2.contourArea(c) >= minimum),
                   key=cv2.contourArea, reverse=True)[:200]
    if mode in ('bridge', 'bridge-multi'):
        max_pieces = 2 if mode == 'bridge' else 4
        candidates = [piece for c in parts for piece in split_bridge(c, max_pieces)]
        if len(candidates) <= 200:
            parts = candidates
    # Read sheets from top to bottom, then left to right within a row.
    boxes = sorted(((cv2.boundingRect(c), c) for c in parts), key=lambda pair:pair[0][1])
    result = {}
    while boxes:
        top = boxes[0][0][1]
        limit = top + boxes[0][0][3]*.45
        row = [pair for pair in boxes if pair[0][1] < limit]
        for box, contour in sorted(row, key=lambda pair:pair[0][0]):
            result[box] = [contour]
        boxes = boxes[len(row):]
    return result


def legacy_regions(image):
    rgba = np.asarray(image)
    h, w = rgba.shape[:2]
    alpha = rgba[:, :, 3]
    if np.mean(alpha < 16) > .02:
        foreground = alpha > 32
    else:
        rgb = rgba[:, :, :3]
        edge = np.concatenate((rgb[0], rgb[-1], rgb[:, 0], rgb[:, -1]))
        color = np.median(edge, axis=0).astype(np.int16)
        foreground = np.max(np.abs(rgb.astype(np.int16)-color), axis=2) > 60

    radius = max(1, round(min(w, h)/340))
    kernel = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2*radius+1,)*2)
    clean = cv2.morphologyEx(foreground.astype('uint8'), cv2.MORPH_CLOSE, kernel)
    contours, _ = cv2.findContours(clean, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
    minimum = max(9, w*h*.0003)
    found = [c for c in contours if cv2.contourArea(c) >= minimum]
    found.sort(key=cv2.contourArea, reverse=True)
    # Rejoin detached lettering inside a design and matching-color parts
    # across narrow white gutters. Do not join unrelated adjacent boxes.
    groups = []
    for contour in found[:200]:
        x, y, cw, ch = cv2.boundingRect(contour)
        local = np.zeros((ch, cw), np.uint8)
        cv2.drawContours(local, [contour], -1, 255, cv2.FILLED, offset=(-x, -y))
        tint = np.array(cv2.mean(rgba[y:y+ch, x:x+cw], mask=local)[:3])
        for group in groups:
            (a, b, gw, gh), base, parts = group
            dx, dy = max(x-a-gw, a-x-cw), max(y-b-gh, b-y-ch)
            enclosed = a <= x and b <= y and a+gw >= x+cw and b+gh >= y+ch
            aligned = abs(x+cw/2-a-gw/2) < gw*.12 or abs(y+ch/2-b-gh/2) < gh*.24
            matching = (max(dx, dy) <= 4.5*radius and aligned and
                        cw*ch < gw*gh*.55 and np.linalg.norm(tint-base) < 40)
            if enclosed or matching:
                parts.append(contour)
                group[0] = cv2.boundingRect(np.vstack(parts))
                break
        else:
            groups.append([(x, y, cw, ch), tint, [contour]])
    return {box: parts for box, _, parts in groups}


def isolate(image, box, mode='auto', mapping=None, joined=()):
    mapping = regions(image, mode) if mapping is None else mapping
    mask = np.zeros((image.height, image.width), np.uint8)
    for key in dict.fromkeys(map(tuple, [box, *joined])):
        contour = mapping.get(key)
        if contour is None:
            raise ValueError('Region unavailable')
        cv2.drawContours(mask, contour, -1, 255, cv2.FILLED)
    return Image.fromarray(np.minimum(mask, np.asarray(image.getchannel('A'))))


def vector_group(art, scale, color, x=0, y=0, smooth=True):
    paths = [f'<path d="{path_data(curve)}"/>' for curve in curves(art, scale, smooth)]
    if not paths:
        raise ValueError('No visible contour')
    return (f'<g transform="translate({x} {y})" fill="none" stroke="{color}" '
            f'stroke-width="{scale*.1:.4f}" stroke-linejoin="round">'
            + ''.join(paths) + '</g>')


def document(w, h, scale, groups, artwork=""):
    return (f'<svg xmlns="http://www.w3.org/2000/svg" width="{w/scale:.4f}mm" '
            f'height="{h/scale:.4f}mm" viewBox="0 0 {w} {h}">'
            + artwork + '<g id="CutContour">' + ''.join(groups) + '</g></svg>')


def svg(art, scale, color, smooth=True):
    return document(*art.size, scale, [vector_group(art, scale, color, smooth=smooth)])
