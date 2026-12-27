import io
import json
import os
import uuid
import urllib.request
import pytest
from PIL import Image, ImageDraw
from worker import upload


@pytest.fixture
def sample(tmp_path, monkeypatch):
    monkeypatch.chdir(tmp_path)
    image = Image.new('RGB', (300, 300), 'white')
    ImageDraw.Draw(image).ellipse((50, 50, 249, 249), fill='red')
    image.save('demo.original', 'PNG')
    return open('demo.original', 'rb').read()


def test_upload(sample):
    assert upload('demo') == dict(w=300, h=300, alpha=False)
    assert open('demo.original', 'rb').read() == sample


def test_bad(sample):
    open('bad.original', 'wb').write(b'invalid')
    with pytest.raises(OSError):
        upload('bad')


def api(path, data=None):
    if isinstance(data, dict):
        data = json.dumps(data).encode()
    with urllib.request.urlopen(os.getenv('STUDIO_URL', 'http://127.0.0.1:3000') + '/api/' + path, data, timeout=50) as res:
        return res.read()


@pytest.mark.skipif(not os.getenv('STUDIO_TEST_API'), reason='needs running app')
def test_api(sample):
    asset = json.loads(api('assets', sample))
    assert Image.open(io.BytesIO(api('assets?id=' + asset['id']))).size == (300, 300)
    item = dict(id=str(uuid.uuid4()), asset=asset, w=50, h=50, x=105, y=148.5,
                angle=0, crop=[0]*4, border=0, color='#ffffff', smooth=True,
                remove=True, tolerance=30, strokes=[])
    doc = dict(version=1, id=str(uuid.uuid4()), name='Print test', sheet=True,
               ppi=300, items=[item])
    assert json.loads(api('projects', doc))['id'] == doc['id']
    assert json.loads(api('projects?id=' + doc['id'])) == doc
    png = Image.open(io.BytesIO(api('render', dict(doc, mode='single'))))
    assert png.size == (591, 591) and png.getpixel((0, 0))[3] == 0
    sheet = Image.open(io.BytesIO(api('render', dict(doc, mode='sheet'))))
    assert sheet.size == (2480, 3508) and sheet.getpixel((1240, 1754))[0] == 255
