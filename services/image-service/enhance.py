"""Local print cleanup. Keep geometry and alpha independent from color filters."""
from detail import restore
import numpy as np
from PIL import Image


def enhance(image, options):
    if not options or not (options['noise'] or options['sharp'] or options.get('deblur')):
        return image
    noise, sharp = options['noise']/100, options['sharp']/100
    rgb = np.asarray(image.convert('RGB'))
    alpha = image.getchannel('A')
    radius = options.get('radius', 1.25)
    deblur = options.get('deblur', 0)/100
    overlap = int(4*radius*(12 if deblur else 1))+8
    mask = np.asarray(alpha)
    result = Image.new('RGBA', image.size)
    # Work in overlapping strips to bound memory on large uploads.
    for y in range(0, image.height, 256):
        top = max(0, y-overlap)
        stop = y+256+overlap
        filtered = restore(rgb[top:stop], mask[top:stop], noise, sharp,
                           deblur, radius, options.get('graphics', False))
        strip = filtered[y-top:y-top+256]
        result.paste(Image.fromarray(strip), (0, y))
    result.putalpha(alpha)
    return result
