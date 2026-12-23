"""Local print cleanup. Keep geometry and alpha independent from color filters."""
import cv2
import numpy as np
from PIL import Image


def enhance(image, options):
    if not options or not (options['noise'] or options['sharp']):
        return image
    noise, sharp = options['noise']/100, options['sharp']/100
    rgb = np.asarray(image.convert('RGB'))
    alpha = image.getchannel('A')
    transparent = alpha.getextrema()[0] < 255
    result = Image.new('RGBA', image.size)
    # Work in overlapping strips to bound memory on large uploads.
    for y in range(0, image.height, 256):
        top = max(0, y-10)
        source = rgb[top:y+266]
        filtered = source
        if noise:
            filtered = cv2.bilateralFilter(source, 7, 8+noise*62, 1+noise*3)
        if sharp:
            gray = cv2.cvtColor(filtered, cv2.COLOR_RGB2GRAY).astype(np.float32)
            detail = gray - cv2.GaussianBlur(gray, (7, 7), 1.25)
            # A soft threshold suppresses noise and limits bright halos.
            delta = np.sign(detail)*np.clip(np.abs(detail)-2, 0, 24)*sharp*1.9
            filtered = np.clip(filtered.astype(np.float32)+delta[..., None], 0, 255).astype('uint8')
        # Do not blend hidden background colors into transparent edges.
        if transparent:
            mask = np.asarray(alpha.crop((0, top, image.width, top+len(source))))
            safe = cv2.erode(mask, np.ones((13, 13), np.uint8)) == 255
            filtered[~safe] = source[~safe]
        strip = filtered[y-top:y-top+256]
        result.paste(Image.fromarray(strip), (0, y))
    result.putalpha(alpha)
    return result
