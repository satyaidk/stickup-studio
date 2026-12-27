from PIL import Image, ImageDraw
from regions import regions, isolate, svg
from render import sticker


def test_template(tmp_path, monkeypatch):
    monkeypatch.chdir(tmp_path)
    for bg in ('white', '#f4e7ff', 'transparent'):
        src = Image.new('RGBA', (600, 320), bg if bg != 'transparent' else (0,0,0,0))
        draw = ImageDraw.Draw(src)
        draw.ellipse((20, 20, 220, 220), 'red')
        draw.ellipse((50, 50, 160, 160), 'white')
        draw.rectangle((260, 120, 400, 250), 'navy')
        src.save('asset.png')
        boxes = list(regions(src))
        assert len(boxes) == 2
        mask = isolate(src, boxes[0])
        assert mask.getpixel((90, 90)) == 255
        assert mask.getpixel((300, 150)) == 0
        item = dict(asset={'id':'asset'}, region=boxes[0], strokes=[], remove=False,
                    crop=[20/600,20/320,379/600,99/320], w=40,h=40,
                    border=2,color='#00ff00',smooth=True,angle=0)
        art = sticker(item, 10)
        assert art.size == (440,440)
        assert art.getpixel((10,220)) == (0,255,0,255)
        assert art.getpixel((0,0))[3] == 0
        path = svg(art,10,'#ff0088')
        assert 'width="44.0000mm"' in path and 'stroke="#ff0088"' in path
        assert path.count(' Z"') == 1

def test_two_printed_rings(tmp_path, monkeypatch):
    monkeypatch.chdir(tmp_path)
    Image.new('RGBA',(100,100),'red').save('art.png')
    item = dict(asset={'id':'art'}, remove=False, strokes=[], crop=[0]*4,
                w=10,h=10,angle=0,border=2,color='#ffffff',smooth=False,
                outline=dict(width=1,color='#0000ff'))
    result = sticker(item,10)
    assert result.size == (160,160)
    assert result.getpixel((5,80)) == (0,0,255,255)
    assert result.getpixel((15,80)) == (255,255,255,255)
    assert result.getpixel((50,80)) == (255,0,0,255)


def test_scan_gradient_and_close_stickers():
    import numpy as np
    paper = np.linspace(226, 255, 800, dtype='uint8')
    src = Image.fromarray(np.tile(paper, (420, 1))).convert('RGBA')
    draw = ImageDraw.Draw(src)
    draw.rectangle((40, 50, 160, 180), '#c5d8eb')
    draw.rectangle((162, 50, 290, 180), 'navy')
    draw.ellipse((600, 220, 730, 360), '#fff0d3')
    draw.rectangle((580, 40, 581, 41), 'black')
    boxes = regions(src)
    assert set(boxes) == {(40, 50, 121, 131), (162, 50, 129, 131), (600, 220, 131, 141)}
    mask = isolate(src, (40, 50, 121, 131))
    assert mask.getpixel((160, 50)) == 255 and mask.getpixel((162, 50)) == 0


def test_scan_translucent_edges_and_modes():
    src = Image.new('RGBA', (600, 400), (0, 0, 0, 0))
    draw = ImageDraw.Draw(src)
    draw.rectangle((0, 20, 80, 120), (100, 20, 10, 18))
    draw.rectangle((2, 22, 78, 118), 'red')
    draw.rectangle((83, 20, 140, 120), 'red')
    assert len(regions(src)) == 2
    assert len(regions(src, 'group')) == 1
    assert isolate(src, (0, 20, 81, 101)).getpixel((0, 30)) == 18
    pale = Image.new('RGBA', (600, 400), 'white')
    ImageDraw.Draw(pale).ellipse((30, 40, 100, 120), '#fff5ff')
    assert not regions(pale)
    assert list(regions(pale, 'detail')) == [(30, 40, 71, 81)]


def test_manual_extraction_samples_crop_and_preserves_printed_white(tmp_path, monkeypatch):
    from render import cutout
    monkeypatch.chdir(tmp_path)
    src = Image.new('RGBA', (400, 200), 'navy')
    draw = ImageDraw.Draw(src)
    draw.rectangle((100, 50, 299, 149), 'white')
    draw.ellipse((140, 60, 260, 140), 'red')
    draw.ellipse((180, 80, 220, 120), 'white')
    src.save('sample.png')
    art = cutout(dict(asset={'id':'sample'}, crop=[.25]*4, strokes=[], remove=True,
                      localMask=True, tolerance=15))
    assert art.size == (200, 100)
    assert art.getpixel((0, 0))[3] == 0
    assert art.getpixel((100, 50)) == (255, 255, 255, 255)


def test_adjusted_batch_box_preserves_black_on_transparency(tmp_path, monkeypatch):
    from render import cutout
    monkeypatch.chdir(tmp_path)
    sheet = Image.new('RGBA', (100, 100))
    ImageDraw.Draw(sheet).rectangle((10, 10, 49, 49), 'black')
    sheet.save('sample.png')
    art = cutout(dict(asset={'id':'sample'}, crop=[0, 0, .5, .5], strokes=[],
                      remove=True, scan='auto', tolerance=15))
    assert art.getbbox() == (10, 10, 50, 50)


def test_bridge_keeps_original_ink():
    sheet = Image.new('RGBA', (300, 160), 'white')
    draw = ImageDraw.Draw(sheet)
    draw.ellipse((10, 20, 129, 139), 'red')
    draw.ellipse((170, 20, 289, 139), 'blue')
    draw.rectangle((120, 79, 180, 81), 'black')
    original, = regions(sheet)
    parts = regions(sheet, 'bridge')
    left, right = parts
    assert left[0] == 10 and right[0]+right[2] == 290
    combined = isolate(sheet, left, 'bridge', parts, [right])
    assert combined.tobytes() == isolate(sheet, original).tobytes()


def test_lasso_preserves_alpha_and_respects_split(tmp_path, monkeypatch):
    from render import cutout
    monkeypatch.chdir(tmp_path)
    sheet = Image.new('RGBA', (100, 100), (25, 30, 60, 127))
    sheet.save('sample.png')
    item = dict(asset={'id':'sample'}, crop=[0,0,.5,0], strokes=[], remove=False,
                lasso=[[0,0],[1,0],[0,1]])
    art = cutout(item)
    assert art.size == (50, 100)
    assert art.getpixel((49, 10))[3] == 127
    assert art.getpixel((49, 90))[3] == 0


def test_join_excludes_intervening_design(tmp_path, monkeypatch):
    from render import cutout
    monkeypatch.chdir(tmp_path)
    sheet = Image.new('RGBA', (200, 100), 'white')
    draw = ImageDraw.Draw(sheet)
    for x in (10, 80, 150):
        draw.ellipse((x, 30, x+39, 69), 'blue')
    sheet.save('sample.png')
    first, middle, last = regions(sheet)
    art = cutout(dict(asset={'id':'sample'}, crop=[.05,.3,.05,.3], strokes=[],
                      region=first, joined=[last], scan='auto', remove=False))
    assert art.size == (180, 40)
    assert [art.getpixel((x, 20))[3] for x in (20, 90, 160)] == [255, 0, 255]
    half = cutout(dict(asset={'id':'sample'}, crop=[.05,.3,.5,.3], strokes=[],
                       region=first, joined=[last], scan='auto', remove=False))
    assert half.tobytes() == art.crop((0, 0, 90, 40)).tobytes()


def test_corner_contact_can_be_separated_without_shrinking_edges():
    sheet = Image.new('RGBA', (180, 150), 'white')
    draw = ImageDraw.Draw(sheet)
    draw.rectangle((10, 10, 69, 69), 'red')
    draw.rectangle((70, 70, 129, 129), 'blue')
    assert len(regions(sheet)) == 1
    assert list(regions(sheet, 'separate')) == [(10, 10, 60, 60), (70, 70, 60, 60)]
    mask = isolate(sheet, (10, 10, 60, 60), 'separate')
    assert mask.getpixel((69, 69)) == 255
    assert mask.getpixel((70, 70)) == 0


def test_jpeg_template_frame_and_reading_order():
    from io import BytesIO
    src = Image.new('RGB', (900, 700), 'white')
    draw = ImageDraw.Draw(src)
    draw.rectangle((3, 3, 895, 695), outline='black', width=2)
    for n in range(12):
        x, y = 30 + 220*(n%4), 40 + 220*(n//4)
        draw.ellipse((x, y, x+168, y+168), ['#f1deeb','#ff5577','#333366','#985ddc'][n%4])
        draw.ellipse((x+55, y+50, x+110, y+110), 'white')
    for quality in (75, 90):
        buffer = BytesIO()
        src.save(buffer, 'JPEG', quality=quality)
        boxes = list(regions(Image.open(buffer).convert('RGBA')))
        assert len(boxes) == 12
        for n, (x, y, width, height) in enumerate(boxes):
            assert abs(x - 30 - 220*(n%4)) <= 3
            assert abs(y - 40 - 220*(n//4)) <= 3
            assert width >= 167 and height >= 167


def test_multiple_narrow_connections_keep_all_ink_and_legacy_boxes():
    sheet = Image.new('RGBA', (460, 160), '#ffffff')
    draw = ImageDraw.Draw(sheet)
    for left, color in [(10, 'red'), (170, 'blue'), (330, 'green')]:
        draw.ellipse((left, 20, left + 119, 139), color)
    draw.rectangle((120, 79, 180, 81), 'black')
    draw.rectangle((280, 79, 340, 81), 'black')
    original, = regions(sheet)
    assert list(regions(sheet, 'bridge')) == [original]

    separated = regions(sheet, 'bridge-multi')
    first, second, third = separated
    assert [first[0], second[0], third[0]] == sorted([first[0], second[0], third[0]])
    assert first[0] == 10 and third[0] + third[2] == 450
    joined = isolate(sheet, first, 'bridge-multi', separated, [second, third])
    assert joined.tobytes() == isolate(sheet, original).tobytes()
    assert sum(isolate(sheet, box, 'bridge-multi', separated).histogram()[255]
               for box in separated) == joined.histogram()[255]
