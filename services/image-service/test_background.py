import json
import subprocess
import sys
import io
from pathlib import Path
from PIL import Image, ImageDraw


def test_picked_color_trim_softness_and_restore(tmp_path, monkeypatch):
    from render import cutout
    monkeypatch.chdir(tmp_path)
    sheet = Image.new('RGBA', (100, 100), 'white')
    draw = ImageDraw.Draw(sheet)
    draw.rectangle((20, 20, 79, 79), 'navy')
    draw.rectangle((40, 40, 59, 59), 'white')
    sheet.save('source.png')
    item = dict(asset={'id':'source'}, remove=False, tolerance=5, crop=[0]*4,
                samples=[[.05,.05]], strokes=[])
    mask = cutout(item).getchannel('A')
    assert mask.getbbox() == (20,20,80,80)
    assert mask.getpixel((50,50)) == 255
    trimmed = cutout(dict(item,trim=2)).getchannel('A')
    assert trimmed.getbbox() == (22,22,78,78)
    feathered = cutout(dict(item,feather=2)).getchannel('A')
    assert 0 < feathered.getpixel((20,50)) < 255
    erase = dict(radius=.1, softness=.8, points=[[.5,.5]], restore=False)
    art = cutout(dict(item,strokes=[erase]))
    assert art.getpixel((50,50))[3] < 5
    assert 0 < art.getpixel((60,50))[3] < 255
    restored = cutout(dict(item,strokes=[erase,dict(erase,restore=True,softness=0)]))
    assert restored.getpixel((50,50)) == sheet.getpixel((50,50))
    assert Image.open('source.png').tobytes() == sheet.tobytes()


def test_sample_respects_crop_and_transparency(tmp_path, monkeypatch):
    from render import cutout
    monkeypatch.chdir(tmp_path)
    sheet = Image.new('RGBA', (100, 100), (0,0,0,120))
    ImageDraw.Draw(sheet).line((50,0,50,99), fill=(0,0,0,0))
    sheet.save('sample.png')
    item = dict(asset={'id':'sample'}, remove=False, tolerance=10,
                crop=[.1,.1,.1,.1],samples=[[.2,.2],[.95,.95]],strokes=[])
    art = cutout(item)
    assert art.getpixel((5,5))[3] == 0
    assert art.getpixel((60,5))[3] == 120


def test_sheet_background_modes(tmp_path):
    root=Path(__file__).resolve().parent
    Image.new('RGBA',(50,50),(255,0,0,255)).save(tmp_path/'art.png')
    item=dict(id='art',asset=dict(id='art',w=50,h=50,alpha=True,bytes=1),
      x=105,y=148.5,w=10,h=10,angle=0,crop=[0,0,0,0],
      border=0,color='#ffffff',smooth=True,remove=False,tolerance=35,strokes=[])
    for mode,color,expected in [('transparent','#123456',(0,0,0,0)),
                                ('solid','#c0d0e0',(192,208,224,255))]:
      doc=dict(version=1,id='project',name='background',sheet=True,ppi=72,
               background=dict(mode=mode,color=color),items=[item])
      data=subprocess.check_output([sys.executable,str(root/'worker.py'),'sheet'],
         cwd=tmp_path,input=json.dumps(doc).encode())
      result=Image.open(io.BytesIO(data))
      assert result.getpixel((0,0))==expected
      assert result.getpixel((round(105*72/25.4),round(148.5*72/25.4)))==(255,0,0,255)
