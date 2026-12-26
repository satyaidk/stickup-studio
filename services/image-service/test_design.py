import pytest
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
    assert text.getbbox() == (0, 0, *text.size)
    assert text.getextrema()[3] == (0, 255)
    assert max(text.size) <= 2000
