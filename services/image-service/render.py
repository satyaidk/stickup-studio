import sys
import base64
from io import BytesIO
import math
from enhance import enhance
from curves import border_distance, preview_paths
import json
from regions import regions, isolate, svg, vector_group, document
from PIL import ImageColor
import cv2
import numpy as np
from PIL import Image, ImageDraw, ImageOps, ImageFilter


def cutout(item, scans=None):
    image = Image.open(item['asset']['id'] + '.png').convert('RGBA')
    w, h = image.size
    alpha = image.getchannel('A')
    mask = alpha.copy()
    if item.get('region'):
        mode = item.get('scan', 'legacy')
        key = (item['asset']['id'], mode)
        if scans is not None and key not in scans:
            scans[key] = regions(image, mode)
        mask = isolate(image, item['region'], mode, scans[key] if scans is not None else None)
    elif item['remove']:
        # A hand-drawn extraction can have a different background from the sheet.
        left, top, right, bottom = item['crop'] if item.get('localMask') else (0, 0, 0, 0)
        x0, y0 = min(w-1, round(left*w)), min(h-1, round(top*h))
        x1, y1 = max(x0+1, round(w*(1-right))), max(y0+1, round(h*(1-bottom)))
        rgb = np.asarray(image)[y0:y1, x0:x1, :3]
        border = np.concatenate([rgb[0], rgb[-1], rgb[:, 0], rgb[:, -1]])
        color = np.median(border, axis=0).astype(np.int16)
        near = np.max(np.abs(rgb.astype(np.int16) - color), axis=2) <= item['tolerance']
        _, labels = cv2.connectedComponents(near.astype('uint8'))
        touching = np.unique(np.concatenate([labels[0], labels[-1], labels[:, 0], labels[:, -1]]))
        mask.paste(0, (x0, y0, x1, y1), Image.fromarray(np.isin(labels, touching[touching > 0])))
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


def sticker(item, scale, scans=None):
    outer = item.get('outline', {})
    inner = round(item['border']*scale)
    pad = round((item['border']+outer.get('width', 0))*scale)
    width, height = [max(1, round(item[k]*scale)) for k in ('w', 'h')]
    if (width + height + 4*pad)**2 > 80_000_000:
        raise ValueError('Sticker too large')
    art = enhance(cutout(item, scans), item.get('enhance')).resize((width, height), Image.Resampling.LANCZOS)
    if pad:
        art = ImageOps.expand(art, pad)
        alpha = np.array(art.getchannel('A'))
        if alpha.max():
            distance = border_distance(alpha, scale, pad, item['smooth'])
            layers = []
            if inner:
                layers.append((inner, item['color']))
            if pad > inner:
                layers.append((pad, outer['color']))
            for radius, color in layers:
                coverage = np.clip(radius + .5 - distance, 0, 1)
                ring = Image.fromarray((coverage * 255).astype('uint8'))
                if item['smooth']:
                    ring = ring.filter(ImageFilter.GaussianBlur(.65))
                layer = Image.new('RGBA', art.size, color)
                layer.putalpha(ring)
                layer.alpha_composite(art)
                art = layer
    return art.rotate(-item['angle'], Image.Resampling.BICUBIC, expand=True)


def render(doc, mode, output=None, scans=None):
    if scans is None:
        scans = {}
    output = output or sys.stdout.buffer
    ppi = doc['ppi']
    scale = ppi / 25.4
    first = doc['items'][0]
    if mode == 'previews':
        results = []
        for item in doc['items']:
            buffer = BytesIO()
            render(dict(doc, items=[item]), 'preview', buffer, scans)
            results.append(base64.b64encode(buffer.getvalue()).decode('ascii'))
        print(json.dumps(results))
        return
    if mode == 'compare':
        source = cutout(first)
        processed = enhance(source, first.get('enhance'))
        factor = 1100/max(source.size)
        size = tuple(max(1, round(n*factor)) for n in source.size)
        pair = Image.new('RGBA', (size[0]*2, size[1]))
        for n, image in enumerate((source, processed)):
            pair.paste(image.resize(size, Image.Resampling.LANCZOS), (size[0]*n, 0))
        pair.save(output, 'PNG', compress_level=2)
        return
    if mode in ('hd', 'fourK'):
        target = 1920 if mode == 'hd' else 3840
        angle = math.radians(first['angle'])
        c, s = abs(math.cos(angle)), abs(math.sin(angle))
        w, h = (first[k]+2*(first['border']+first.get('outline', {}).get('width', 0)) for k in ('w', 'h'))
        longest = max(w*c+h*s, w*s+h*c)
        scale = target/longest
        ppi = scale*25.4
    if mode == 'detect':
        with Image.open(first['asset']['id'] + '.png') as source:
            mapping = regions(source, first.get('scan','auto'))
            paths = [[cv2.approxPolyDP(c, .6, True)[:, 0].tolist() for c in parts]
                     for parts in mapping.values()]
            print(json.dumps({'boxes': list(mapping), 'paths': paths}))
        return
    if mode == 'sheetCut':
        groups = []
        for item in doc['items']:
            art = sticker(item, scale, scans)
            groups.append(vector_group(art, scale, item.get('cut', {}).get('color', '#ff0088'),
                                       round(item['x']*scale-art.width/2),
                                       round(item['y']*scale-art.height/2), item['smooth']))
        print(document(210*scale, 297*scale, scale, groups))
        return
    if mode == 'sheet':
        background=doc.get('background',{'mode':'transparent','color':'#ffffff'})
        fill=background['color'] if background['mode']=='solid' else (0,0,0,0)
        result = Image.new('RGBA', (round(210*scale), round(297*scale)), fill)
        for item in doc['items']:
            art = sticker(item, scale, scans)
            result.alpha_composite(art, (round(item['x']*scale-art.width/2),
                                         round(item['y']*scale-art.height/2)))
    else:
        if mode == 'preview':
            scale = 850 / (max(first['w'], first['h'])+2*(first['border']+first.get('outline', {}).get('width', 0)))
        result = sticker(first, scale, scans)
    if mode in ('hd', 'fourK') and max(result.size) != target:
        # Account for integer padding and rotation rounding.
        ratio = target/max(result.size)
        result = result.resize(tuple(max(1, round(v*ratio)) for v in result.size),
                               Image.Resampling.LANCZOS)
    cut = first.get('cut', {})
    color = cut.get('color', '#ff0088')
    if mode == 'cutline':
        print(svg(result, scale, color, first['smooth']))
        return
    if mode == 'preview' and cut.get('visible'):
        pixels = np.array(result)
        paths = preview_paths(result, scale, first['smooth'])
        cv2.polylines(pixels, paths, True, ImageColor.getrgb(color)+(255,), 4, cv2.LINE_AA, shift=4)
        result = Image.fromarray(pixels)
    result.save(output, 'PNG', dpi=(ppi, ppi))
