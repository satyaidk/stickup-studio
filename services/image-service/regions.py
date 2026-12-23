"""Detect separate designs in normalized source coordinates."""
import cv2
import numpy as np
from PIL import Image


def regions(image):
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


def isolate(image, box):
    contour = regions(image).get(tuple(box))
    if contour is None:
        raise ValueError('Region unavailable')
    mask = np.zeros((image.height, image.width), np.uint8)
    cv2.drawContours(mask, contour, -1, 255, cv2.FILLED)
    return Image.fromarray(np.minimum(mask, np.asarray(image.getchannel('A'))))


def outlines(art):
    alpha = np.asarray(art.getchannel('A'))
    contours, _ = cv2.findContours((alpha >= 128).astype('uint8'),
                                  cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
    return [cv2.approxPolyDP(c, .75, True) for c in contours if cv2.contourArea(c) >= 4]


def vector_group(art, scale, color, x=0, y=0):
    paths = []
    for contour in outlines(art):
        pts = ' L'.join(f'{x+.5} {y+.5}' for x, y in contour[:, 0])
        paths.append(f'<path d="M{pts} Z"/>')
    if not paths:
        raise ValueError('No visible contour')
    return (f'<g transform="translate({x} {y})" fill="none" stroke="{color}" '
            f'stroke-width="{scale*.1:.4f}" stroke-linejoin="round">'
            + ''.join(paths) + '</g>')


def document(w, h, scale, groups):
    return (f'<svg xmlns="http://www.w3.org/2000/svg" width="{w/scale:.4f}mm" '
            f'height="{h/scale:.4f}mm" viewBox="0 0 {w} {h}">'
            '<g id="CutContour">' + ''.join(groups) + '</g></svg>')


def svg(art, scale, color):
    return document(*art.size, scale, [vector_group(art, scale, color)])
