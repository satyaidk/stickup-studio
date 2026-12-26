"""Render editable sticker specifications into transparent source artwork."""
import math
from PIL import Image, ImageDraw, ImageFont


def face(spec, size):
    variant = int(spec['bold']) + 2*int(spec['italic'])
    base, fallback = {'Sans': ('arial', 'DejaVuSans'), 'Serif': ('georgia', 'DejaVuSerif'),
                      'Mono': ('cour', 'DejaVuSansMono')}[spec['font']]
    suffix = ['', 'b', 'i', 'z'] if base == 'georgia' else ['', 'bd', 'i', 'bi']
    try:
        return ImageFont.truetype(base + suffix[variant] + '.ttf', size)
    except OSError:
        slant = 'Italic' if base == 'georgia' else 'Oblique'
        return ImageFont.truetype(fallback + ['', '-Bold', '-'+slant, '-Bold'+slant][variant] + '.ttf', size)


def raster(spec):
    shape = spec['shape']
    if spec.get('_element'):
        image=Image.new('RGBA',(2048,2048))
        draw=ImageDraw.Draw(image)
        color=spec['fill']
        bounds=(0,0,2047,2047)
        if shape=='Circle':draw.ellipse(bounds,fill=color)
        elif shape in ('Label','Square'):draw.rounded_rectangle(bounds,radius=180 if shape=='Label' else 0,fill=color)
        elif shape in ('Star','Seal'):
            count=16 if shape=='Seal' else 5
            draw.polygon([(1024+(1023 if n%2==0 else 914 if count==16 else 555)*math.sin(math.pi*n/count),
                           1024-(1023 if n%2==0 else 914 if count==16 else 555)*math.cos(math.pi*n/count)) for n in range(count*2)],fill=color)
        elif shape=='Heart':
            draw.polygon([(1024+1023*math.sin(n*math.pi/360)**3,
                           822-68*(13*math.cos(n*math.pi/360)-5*math.cos(2*n*math.pi/360)-2*math.cos(3*n*math.pi/360)-math.cos(4*n*math.pi/360))) for n in range(720)],fill=color)
        return add_text(image,spec)
    w, h = 2048, 1024 if shape == 'Label' else 2048
    image = Image.new('RGBA', (w, h))
    if spec.get('_element'):
        image=get_shape(image,spec)
        return add_text(image,spec)
    draw = ImageDraw.Draw(image)
    bounds = (0, 0, w-1, h-1)
    color=spec['fill']
    if shape == 'Circle':
        draw.ellipse(bounds, fill=color)
    elif shape in ('Label','Square'):
        draw.rounded_rectangle(bounds,radius=180 if shape=='Label' else 0,fill=color)
    elif shape in ('Star','Seal'):
        count=16 if shape=='Seal' else 5
        points=[]
        for n in range(count*2):
            angle=math.pi*n/count
            radius=1023 if n%2==0 else (914 if count==16 else 555)
            points.append((1024+radius*math.sin(angle),1024-radius*math.cos(angle)))
        draw.polygon(points,fill=color)
    elif shape=='Heart':
        points=[]
        for n in range(720):
            a=n*math.pi/360
            y=13*math.cos(a)-5*math.cos(2*a)-2*math.cos(3*a)-math.cos(4*a)
            points.append((1024+1023*math.sin(a)**3,822-68*y))
        draw.polygon(points,fill=color)
    return add_text(image,spec)


def get_shape(image,spec):
    shape=spec['shape']
    w,h=image.size
    draw = ImageDraw.Draw(image)
    bounds = (0, 0, w-1, h-1)
    color = spec['fill']
    if shape == 'Circle':
        draw.ellipse(bounds, fill=color)
    elif shape in ('Label', 'Square'):
        draw.rounded_rectangle(bounds, radius=180 if shape == 'Label' else 0, fill=color)
    elif shape in ('Seal', 'Star'):
        count = 16 if shape == 'Seal' else 5
        points = []
        for n in range(count*2):
            angle = math.pi*n/count
            radius = 1023 if n%2 == 0 else (914 if count == 16 else 555)
            points.append((1024+radius*math.sin(angle), 1024-radius*math.cos(angle)))
        draw.polygon(points, fill=color)
    elif shape == 'Heart':
        points = []
        for n in range(720):
            a = n*math.pi/360
            y = 13*math.cos(a)-5*math.cos(2*a)-2*math.cos(3*a)-math.cos(4*a)
            points.append((1024+1023*math.sin(a)**3, 822-68*y))
        draw.polygon(points, fill=color)

    return add_text(image, spec)


def add_text(image, spec):
    draw = ImageDraw.Draw(image)
    w,h=image.size
    shape=spec['shape']
    text = spec['text'].strip()
    if spec.get('uppercase'):
        text = text.upper()
    if text:
        # Fit the ink bounds, including italic overhangs, inside each silhouette.
        element_mode=bool(spec.get('_element'))
        width, height, center = {
            'Text only': (2000, 2000, 1024), 'Label': (1792, 812, 512),
            'Circle': (1410, 1410, 1024), 'Square': (1780, 1780, 1024),
            'Seal': (1260, 1260, 1024), 'Star': (760, 760, 1024),
            'Heart': (1200, 660, 875)
        }[shape]
        def measure(size):
            style = dict(font=face(spec, size), align=spec['align'],
                         stroke_width=round(size*spec.get('stroke', 0)/100),
                         spacing=round(size*spec['spacing']/100))
            l, t, r, b = draw.multiline_textbbox((0, 0), text, **style)
            return style, l, t, r-l, b-t

        _, _, _, tw, th = measure(128)
        scale = 1 if shape == 'Text only' else spec['scale']/100
        size = min(3000, int(128*scale*min(width/max(1,tw), height/max(1,th))))
        while size>0:
            style, left, top, tw, th = measure(size)
            if tw<=width and th<=height:
                break
            size -= max(1, size//40)
        if size<1:
            raise ValueError('Text too long')
        draw.multiline_text(((w-tw)//2-left, center-th//2-top), text, fill=spec['ink'],
                            stroke_fill=spec.get('strokeColor', '#201736'), **style)
    if image.getbbox() is None:
        raise ValueError('No visible artwork')
    return image


def artwork(spec):
    """Place each layer inside the base frame without changing its print size."""
    canvas = raster(spec)
    for element in spec.get('elements', []):
        if element.get('hidden'):
            continue
        art=raster({**element,'_element':True})
        if element['rotation']:
            art=art.rotate(-element['rotation'],Image.Resampling.BICUBIC)
        size=round(min(canvas.size)*element['size']/100)
        art=art.resize((size,size),Image.Resampling.LANCZOS)
        if element['opacity'] < 100:
            art.putalpha(art.getchannel('A').point(lambda v: v*element['opacity']/100))
        x=round((canvas.width-size)*element['x']/100)
        y=round((canvas.height-size)*element['y']/100)
        canvas.alpha_composite(art, (x, y))
    return canvas
