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
