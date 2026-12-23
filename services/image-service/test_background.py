import json
import subprocess
import sys
import io
from pathlib import Path
from PIL import Image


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
