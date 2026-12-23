import sys
import cv2
import numpy as np
from PIL import Image, ImageDraw, ImageOps, ImageFilter


def cutout(item):
    image = Image.open(item['asset']['id'] + '.png').convert('RGBA')
    w, h = image.size
    alpha = image.getchannel('A')
    mask = alpha.copy()
    if item['remove']:
        rgb = np.asarray(image)[:, :, :3]
        border = np.concatenate([rgb[0], rgb[-1], rgb[:, 0], rgb[:, -1]])
        color = np.median(border, axis=0).astype(np.int16)
        near = np.max(np.abs(rgb.astype(np.int16) - color), axis=2) <= item['tolerance']
        _, labels = cv2.connectedComponents(near.astype('uint8'))
        touching = np.unique(np.concatenate([labels[0], labels[-1], labels[:, 0], labels[:, -1]]))
        mask.paste(0, mask=Image.fromarray(np.isin(labels, touching[touching > 0])))
    for stroke in item['strokes']:
        region = Image.new('L', image.size)
        draw = ImageDraw.Draw(region)
        r = max(1, round(min(w, h) * stroke['radius']))
        points = [(round(x*w), round(y*h)) for x, y in stroke['points']]
        draw.line(points, 255, width=2*r, joint='curve')
        for x, y in (points[0], points[-1]):
            draw.ellipse((x-r, y-r, x+r, y+r), 255)
        mask.paste(alpha if stroke['restore'] else 0, mask=region)
    image.putalpha(mask)
    l, t, right, bottom = item['crop']
    x, y = min(w-1, round(w*l)), min(h-1, round(h*t))
    return image.crop((x, y, max(x+1, round(w*(1-right))), max(y+1, round(h*(1-bottom)))))


def sticker(item, scale):
    pad = round(item['border']*scale)
    width, height = [max(1, round(item[k]*scale)) for k in ('w', 'h')]
    if (width + height + 4*pad)**2 > 80_000_000:
        raise ValueError('Sticker too large')
    art = cutout(item).resize((width, height), Image.Resampling.LANCZOS)
    if pad:
        art = ImageOps.expand(art, pad)
        alpha = np.array(art.getchannel('A'))
        if alpha.max():
            distance = cv2.distanceTransform((alpha == 0).astype('uint8'), cv2.DIST_L2, 5)
            ring = Image.fromarray((distance <= pad).astype('uint8') * 255)
            if item['smooth']:
                ring = ring.filter(ImageFilter.GaussianBlur(.65))
            layer = Image.new('RGBA', art.size, item['color'])
            layer.putalpha(ring)
            layer.alpha_composite(art)
            art = layer
    return art.rotate(-item['angle'], Image.Resampling.BICUBIC, expand=True)


def render(doc, mode):
    ppi = doc['ppi']
    scale = ppi / 25.4
    first = doc['items'][0]
    if mode == 'sheet':
        result = Image.new('RGBA', (round(210*scale), round(297*scale)))
        for item in doc['items']:
            art = sticker(item, scale)
            result.alpha_composite(art, (round(item['x']*scale-art.width/2),
                                         round(item['y']*scale-art.height/2)))
    else:
        if mode == 'preview':
            scale = 850 / (max(first['w'], first['h'])+2*first['border'])
        result = sticker(first, scale)
    result.save(sys.stdout.buffer, 'PNG', dpi=(ppi, ppi))
