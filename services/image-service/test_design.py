import pytest
from PIL import ImageChops
from design import artwork


SPEC = dict(font='Sans', shape='Label', text='Café\nFresh', bold=True, italic=True,
            align='center', ink='#ffffff', fill='#351994', scale=100, spacing=20)


@pytest.mark.parametrize('shape', ['Label', 'Circle', 'Square', 'Seal', 'Star', 'Heart'])
def test_lettering_stays_inside_shape(shape):
    plain = artwork(dict(SPEC, shape=shape, text=''))
    labelled = artwork(dict(SPEC, shape=shape))
    assert labelled.size == plain.size
    assert labelled.getchannel('A').tobytes() == plain.getchannel('A').tobytes()
    assert labelled.tobytes() != plain.tobytes()


@pytest.mark.parametrize('font', ['Sans', 'Serif', 'Mono'])
def test_transparent_type_uses_ink_bounds(font):
    text = artwork(dict(SPEC, shape='Text only', font=font))
    assert 0 < text.getbbox()[0] < text.getbbox()[2] <= text.width
    assert text.getextrema()[3] == (0, 255)
    assert max(text.size) <= 2000


def test_composition_order_position_opacity_and_visibility():
    base = dict(SPEC, shape='Label', text='', fill='#000000')
    red = dict(base, shape='Square', x=0, y=0, size=50, rotation=0, opacity=100, fill='#ff0000')
    blue = dict(red, fill='#0000ff', opacity=50)
    def compose(*layers):
        return artwork(dict(base, elements=layers))
    image = compose(red, blue)
    assert image.size == (2048, 1024)
    assert image.getpixel((250, 250)) == (127, 0, 128, 255)
    assert compose(blue, red).getpixel((250, 250)) == (255, 0, 0, 255)
    assert compose(red, dict(blue, hidden=True)).tobytes() == compose(red).tobytes()
    moved = compose(dict(red, rotation=45, x=100, y=100))
    assert moved.getpixel((250, 250)) == (0, 0, 0, 255)
    assert moved.getpixel((1792, 768)) == (255, 0, 0, 255)


def test_uppercase_outline_and_old_design_compatibility():
    plain = artwork(SPEC)
    assert plain.tobytes() == artwork(dict(SPEC, elements=[])).tobytes()
    upper = artwork(dict(SPEC, uppercase=True))
    assert upper.tobytes() == artwork(dict(SPEC, text=SPEC['text'].upper())).tobytes()
    stroked = artwork(dict(SPEC, stroke=8, strokeColor='#ff0000'))
    assert (255, 0, 0, 255) in {color for _, color in stroked.getcolors(stroked.width * stroked.height)}
    assert stroked.getchannel('A').tobytes() == plain.getchannel('A').tobytes()


def test_composed_text_stays_at_requested_position_and_inside_base():
    base=dict(SPEC,shape='Square',text='',fill='#112233')
    layer=dict(SPEC,shape='Text only',text='TOP',font='Sans',bold=True,
               italic=False,align='center',ink='#ffffff',fill='#ffffff',
               x=0,y=0,size=20,rotation=0,opacity=100)
    image=artwork(dict(base,elements=[layer]))
    plain = artwork(base)
    assert image.getchannel('A').tobytes() == plain.getchannel('A').tobytes()
    changed = ImageChops.difference(image.convert('RGB'), plain.convert('RGB')).getbbox()
    assert changed is not None
    assert 0 <= changed[0] < changed[2] <= round(image.width * .2)
    assert 0 <= changed[1] < changed[3] <= round(image.height * .2)


def test_photo_layer_keeps_aspect_and_can_be_hidden(tmp_path, monkeypatch):
    from PIL import Image
    from uuid import uuid4
    monkeypatch.chdir(tmp_path)
    asset_id = str(uuid4())
    image = Image.new('RGBA', (400, 200), '#12a97d')
    image.save(asset_id + '.png')
    base = dict(SPEC, shape='Transparent', text='')
    layer = dict(SPEC, photo={'id': asset_id}, x=50, y=50, size=50, rotation=0, opacity=100)
    output = artwork(dict(base, elements=[layer]))
    x0, y0, x1, y1 = output.getbbox()
    assert x1 - x0 == 2 * (y1 - y0)
    rotated = artwork(dict(base, elements=[dict(layer, rotation=90)]))
    x0, y0, x1, y1 = rotated.getbbox()
    assert y1 - y0 == 2 * (x1 - x0)
    label = dict(SPEC, elements=[dict(layer, hidden=True)])
    assert artwork(label).tobytes() == artwork(SPEC).tobytes()
    assert Image.open(asset_id + '.png').tobytes() == image.tobytes()
