from PIL import Image, ImageDraw
from render import cutout, sticker


def test_cutout(tmp_path, monkeypatch):
    monkeypatch.chdir(tmp_path)
    src = Image.new('RGB', (100, 100), 'white')
    ImageDraw.Draw(src).rectangle((20, 20, 79, 79), 'red')
    src.save('test.png')
    item = dict(asset={'id':'test'}, remove=True, tolerance=10, strokes=[],
                crop=[0]*4, w=50, h=50, border=2, smooth=False, color='#0000ff', angle=0)
    assert cutout(item).getbbox() == (20, 20, 80, 80)
    stroke = dict(restore=False, points=[[.5,.5]], radius=.05)
    item['strokes'].append(stroke)
    assert cutout(item).getpixel((50, 50))[3] == 0
    item['strokes'].append(dict(stroke, restore=True))
    assert cutout(item).getpixel((50, 50))[3] == 255
    out = sticker(item, 2)
    assert out.size == (108, 108)
    assert out.getpixel((21, 54)) == (0, 0, 255, 255)
    assert out.getpixel((0, 0))[3] == 0
    item.update(crop=[.2,0,.2,0], w=30, angle=90)
    assert sticker(item, 2).size == (108, 68)
