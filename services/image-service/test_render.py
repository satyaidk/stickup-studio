from PIL import Image, ImageDraw, ImageOps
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

def test_flip_mirrors_cropped_sticker_and_mask_before_rotation(tmp_path, monkeypatch):
    monkeypatch.chdir(tmp_path)
    src = Image.new('RGBA', (120, 100))
    draw = ImageDraw.Draw(src)
    draw.rectangle((20, 10, 90, 80), fill='red')
    draw.rectangle((65, 10, 90, 80), fill='blue')
    src.save('test.png')
    item = dict(asset={'id': 'test'}, remove=False,
                strokes=[dict(restore=False, points=[[.3, .3]], radius=.05)],
                crop=[.1, .05, .2, .1], w=45, h=30, border=2,
                smooth=False, color='#ffffff', angle=0)
    original = sticker(item, 2)
    assert sticker(dict(item, flipX=True), 2).tobytes() == ImageOps.mirror(original).tobytes()
    assert sticker(dict(item, flipY=True), 2).tobytes() == ImageOps.flip(original).tobytes()
    expected = ImageOps.flip(ImageOps.mirror(original)).transpose(Image.Transpose.ROTATE_270)
    rotated = sticker(dict(item, flipX=True, flipY=True, angle=90), 2)
    assert rotated.size == expected.size
    assert rotated.tobytes() == expected.tobytes()


def test_cut_offset_and_unified_boundary_do_not_change_print_artwork():
    from render import cut_geometry
    from curves import curves
    art = Image.new('RGBA', (140, 100))
    draw = ImageDraw.Draw(art)
    draw.rectangle((10, 20, 49, 79), fill='red')
    draw.rectangle((90, 20, 129, 79), fill='green')
    before = art.tobytes()
    contour, pad = cut_geometry(art, 10, {'offset': 1, 'unified': True})
    assert len(list(curves(art, 10))) == 2
    assert len(list(curves(contour, 10))) == 1
    assert contour.getbbox() == (pad, pad + 10, pad + 140, pad + 90)
    assert art.tobytes() == before


def test_bleed_extends_color_beyond_trim_and_preserves_holes():
    from render import bleed_art, cut_geometry
    art = Image.new('RGBA', (40, 40))
    draw = ImageDraw.Draw(art)
    draw.rectangle((8, 8, 31, 31), fill='#ff0000')
    draw.rectangle((16, 16, 23, 23), fill=(0, 0, 0, 0))
    trim, trim_pad = cut_geometry(art, 4, {'offset': 1})
    bleed, pad = bleed_art(art, trim, trim_pad, 4)
    assert bleed.getpixel((pad, pad + 20)) == (255, 0, 0, 255)
    assert bleed.getpixel((pad - 1, pad + 20))[3] == 0
    assert bleed.getpixel((pad + 20, pad + 20))[3] == 0
    assert art.getpixel((0, 20))[3] == 0
