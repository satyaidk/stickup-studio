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
