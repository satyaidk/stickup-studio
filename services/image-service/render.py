import sys
import base64
from io import BytesIO
import math
from enhance import enhance
from curves import border_distance, curves, preview_paths
import json
from regions import regions, isolate, svg, vector_group, document
from PIL import ImageColor
import cv2
import numpy as np
from PIL import Image, ImageDraw, ImageOps, ImageFilter, ImageChops


def remove_samples(image, mask, item):
    """Remove connected colors inside the crop. Transparent gaps block the fill."""
    w, h = image.size
    l, t, r, b = item['crop']
    x, y = min(w-1, round(w*l)), min(h-1, round(h*t))
    box = (x, y, max(x+1, round(w*(1-r))), max(y+1, round(h*(1-b))))
    rgb = np.array(image.crop(box).convert('RGB'))
    height, width = rgb.shape[:2]
    blocked = np.pad((np.asarray(mask.crop(box)) == 0).astype(np.uint8), 1)
    tolerance = (item['tolerance'],)*3
    flags = 4 | cv2.FLOODFILL_MASK_ONLY | cv2.FLOODFILL_FIXED_RANGE | (2 << 8)
    for u, v in item['samples']:
        px, py = min(w-1, int(u*w))-x, min(h-1, int(v*h))-y
        if 0 <= px < width and 0 <= py < height and not blocked[py+1, px+1]:
            cv2.floodFill(rgb, blocked, (px, py), 0, tolerance, tolerance, flags)
    mask.paste(0, box, Image.fromarray(blocked[1:-1, 1:-1] == 2))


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
        mask = isolate(image, item['region'], mode, scans[key] if scans is not None else None,
                       item.get('joined', ()))
    elif item['remove'] and not (item.get('scan') and np.mean(np.asarray(alpha) < 16) > .02):
        # Corrected scan boxes on transparent sheets already have a source mask.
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
    if item.get('lasso'):
        boundary = Image.new('L', image.size)
        points = [(round(x*w), round(y*h)) for x, y in item['lasso']]
        ImageDraw.Draw(boundary).polygon(points, fill=255)
        mask.paste(0, mask=ImageOps.invert(boundary))
    if item.get('samples'):
        remove_samples(image, mask, item)
    trim = item.get('trim', 0)
    if trim:
        kernel = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2*trim+1,)*2)
        mask = Image.fromarray(cv2.erode(np.asarray(mask), kernel))
    if item.get('feather'):
        mask = ImageChops.darker(alpha, mask.filter(ImageFilter.GaussianBlur(item['feather'])))
    for stroke in item['strokes']:
        r = max(1, round(min(w, h) * stroke['radius']))
        blur = r * stroke.get('softness', 0) / 3
        margin = r + math.ceil(blur*4) + 2
        xs, ys = zip(*[(round(x*w), round(y*h)) for x, y in stroke['points']])
        box = (max(0, min(xs)-margin), max(0, min(ys)-margin),
               min(w, max(xs)+margin), min(h, max(ys)+margin))
        region = Image.new('L', (box[2]-box[0], box[3]-box[1]))
        draw = ImageDraw.Draw(region)
        points = [(x-box[0], y-box[1]) for x,y in zip(xs,ys)]
        draw.line(points, 255, width=2*r, joint='curve')
        for x, y in (points[0], points[-1]):
            draw.ellipse((x-r, y-r, x+r, y+r), 255)
        if blur:
            region = region.filter(ImageFilter.GaussianBlur(blur))
        mask.paste(alpha.crop(box) if stroke['restore'] else 0, box, region)
    image.putalpha(mask)
    l, t, right, bottom = item['crop']
    x, y = min(w-1, round(w*l)), min(h-1, round(h*t))
    return image.crop((x, y, max(x+1, round(w*(1-right))), max(y+1, round(h*(1-bottom)))))


def orient(art, item):
    if item.get('flipX'):
        art = ImageOps.mirror(art)
    if item.get('flipY'):
        art = ImageOps.flip(art)
    return art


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
    return orient(art, item).rotate(-item['angle'], Image.Resampling.BICUBIC, expand=True)


def cut_geometry(art, scale, cut):
    """Return the cut mask and its padding around the printed artwork."""
    radius = cut.get('offset', 0) * scale
    if not radius and not cut.get('unified'):
        return art, 0
    pad = math.ceil(radius) + 2 if radius else 0
    if (art.width + 2*pad) * (art.height + 2*pad) > 40_000_000:
        raise ValueError('Cut outline too large')
    alpha = np.asarray(ImageOps.expand(art.getchannel('A'), pad))
    mask = (alpha >= 128).astype(np.uint8)
    if cut.get('unified'):
        contours, _ = cv2.findContours(mask, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
        if contours:
            hull = cv2.convexHull(np.concatenate(contours))
            cv2.fillConvexPoly(mask, hull, 1)
    if radius and mask.any():
        distance = cv2.distanceTransform(1 - mask, cv2.DIST_L2, cv2.DIST_MASK_PRECISE)
        mask = (distance <= radius).astype(np.uint8)
    geometry = Image.new('RGBA', (mask.shape[1], mask.shape[0]))
    geometry.putalpha(Image.fromarray(mask * 255))
    return geometry, pad


def svg_artwork(image, x=0, y=0, width=None, height=None):
    buffer = BytesIO()
    image.save(buffer, 'PNG')
    encoded = base64.b64encode(buffer.getvalue()).decode('ascii')
    width, height = width or image.width, height or image.height
    return (f'<g id="Artwork"><image x="{x}" y="{y}" width="{width}" height="{height}" '
            f'preserveAspectRatio="none" href="data:image/png;base64,{encoded}"/></g>')


def paper_mm(doc):
    paper = doc.get('paper', {})
    return paper.get('width', 210), paper.get('height', 297)


def bleed_art(art, cut, cut_pad, radius):
    """Extend nearby edge colors past the cut without repainting interior holes."""
    bleed_pad = math.ceil(radius)
    pad = cut_pad + bleed_pad
    width, height = art.width + 2*pad, art.height + 2*pad
    if width * height > 16_000_000:
        raise ValueError('Sticker bleed exceeds 16 MP')

    geometry = np.asarray(ImageOps.expand(cut.getchannel('A'), bleed_pad)) >= 128
    padded = ImageOps.expand(art, pad)
    pixels = np.array(padded)
    opaque = (pixels[:, :, 3] >= 128).astype(np.uint8)
    if not opaque.any() or not geometry.any():
        return padded, pad

    exterior, _ = cv2.findContours(opaque, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
    interior = cv2.drawContours(opaque.copy(), exterior, -1, 1, cv2.FILLED)
    distance = cv2.distanceTransform((~geometry).astype(np.uint8), cv2.DIST_L2, cv2.DIST_MASK_PRECISE)
    rows, columns = np.nonzero((distance <= radius) & (interior == 0))
    if len(rows):
        _, nearest = cv2.distanceTransformWithLabels(1 - opaque, cv2.DIST_L2, 5,
                                                     labelType=cv2.DIST_LABEL_PIXEL)
        colors = np.empty((int(nearest.max()) + 1, 3), np.uint8)
        colors[nearest[opaque != 0]] = pixels[opaque != 0, :3]
        pixels[rows, columns, :3] = colors[nearest[rows, columns]]
        pixels[rows, columns, 3] = 255
    return Image.fromarray(pixels), pad


def sheet_art(page, dimensions, scale, scans, *, bleed=0, cutlines=None):
    size = tuple(round(mm * scale) for mm in dimensions)
    if math.prod(size) > 40_000_000:
        raise ValueError('Sheet exceeds 40 MP')
    background = page.get('background', {'mode': 'transparent', 'color': '#ffffff'})
    fill = background['color'] if background['mode'] == 'solid' else (0, 0, 0, 0)
    result = Image.new('RGBA', size, fill)
    for item in page['items']:
        if item.get('hidden'):
            continue
        art = sticker(item, scale, scans)
        left = round(item['x'] * scale - art.width/2)
        top = round(item['y'] * scale - art.height/2)
        if bleed or cutlines is not None:
            geometry, padding = cut_geometry(art, scale, item.get('cut', {}))
            if cutlines is not None:
                paths = list(curves(geometry, scale, item['smooth']))
                if not paths:
                    raise ValueError('No visible cut contour')
                cutlines.extend((path, left - padding, top - padding) for path in paths)
            if bleed:
                art, pad = bleed_art(art, geometry, padding, bleed * scale)
                left -= pad
                top -= pad
        result.alpha_composite(art, (left, top))
    return result


def print_pdf(doc, output, scale, scans, one_sticker):
    from pdf_output import pdf_canvas, add_page

    if one_sticker:
        first = doc['items'][0]
        art = sticker(first, scale, scans)
        edge = 2 * (first['border'] + first.get('outline', {}).get('width', 0))
        width, height = first['w'] + edge, first['h'] + edge
        angle = math.radians(first['angle'])
        c, s = abs(math.cos(angle)), abs(math.sin(angle))
        dimensions = width*c + height*s, height*c + width*s
        pdf = pdf_canvas(output, dimensions)
        add_page(pdf, art, dimensions, [], False)
    else:
        dimensions = paper_mm(doc)
        pages = list(doc.get('otherPages', []))
        pages.insert(doc.get('pageIndex', 0), doc)
        pixels = math.prod(round(mm * scale) for mm in dimensions)
        if pixels * len(pages) > 60_000_000:
            raise ValueError('PDF exceeds 60 MP')
        options = doc.get('pdfOptions', {})
        pdf = pdf_canvas(output, dimensions)
        for page in pages:
            cutlines = [] if options.get('cutlines') else None
            art = sheet_art(page, dimensions, scale, scans, bleed=options.get('bleed', 0),
                            cutlines=cutlines)
            add_page(pdf, art, dimensions, cutlines, options.get('registration', False))
    pdf.save()


def render(doc, mode, output=None, scans=None):
    if scans is None:
        scans = {}
    output = output or sys.stdout.buffer
    ppi = doc['ppi']
    scale = ppi / 25.4
    if mode in ('sheetPdf', 'singlePdf'):
        print_pdf(doc, output, scale, scans, mode == 'singlePdf')
        return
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
        for n, image in enumerate((orient(source, first), orient(processed, first))):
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
    if mode in ('sheetCut', 'sheetSvg'):
        groups = []
        for item in doc['items']:
            art, _ = cut_geometry(sticker(item, scale, scans), scale, item.get('cut', {}))
            groups.append(vector_group(art, scale, item.get('cut', {}).get('color', '#ff0088'),
                                       round(item['x']*scale-art.width/2),
                                       round(item['y']*scale-art.height/2), item['smooth']))
        dimensions = paper_mm(doc)
        width, height = (mm*scale for mm in dimensions)
        artwork = svg_artwork(sheet_art(doc, dimensions, scale, scans), width=width, height=height) if mode == 'sheetSvg' else ''
        print(document(width, height, scale, groups, artwork))
        return
    if mode == 'sheet':
        result = sheet_art(doc, paper_mm(doc), scale, scans)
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
    if mode == 'stickerSvg':
        geometry, pad = cut_geometry(result, scale, cut)
        group = vector_group(geometry, scale, color, smooth=first['smooth'])
        print(document(*geometry.size, scale, [group], svg_artwork(result, pad, pad)))
        return
    if mode == 'cutline':
        geometry, _ = cut_geometry(result, scale, cut)
        print(svg(geometry, scale, color, first['smooth']))
        return
    if mode == 'preview' and cut.get('visible'):
        geometry, pad = cut_geometry(result, scale, cut)
        pixels = np.array(ImageOps.expand(result, pad))
        paths = preview_paths(geometry, scale, first['smooth'])
        cv2.polylines(pixels, paths, True, ImageColor.getrgb(color)+(255,), 4, cv2.LINE_AA, shift=4)
        result = Image.fromarray(pixels)
    result.save(output, 'PNG', dpi=(ppi, ppi))
