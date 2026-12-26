import json
import sys
from PIL import Image, ImageOps


def upload(key):
    with Image.open(key + '.original', formats=['PNG', 'JPEG', 'WEBP']) as src:
        if (max(src.size) > 8000 or src.width * src.height > 16_000_000
                or src.mode not in ('1', 'L', 'LA', 'P', 'RGB', 'RGBA')
                or getattr(src, 'is_animated', False)):
            raise ValueError('Unsupported image')
        img = ImageOps.exif_transpose(src).convert('RGBA')
        if img.width * img.height > 40_000_000:
            raise ValueError('Output image exceeds 40 MP')
        img.info.clear()
        img.save(key + '.png')
        return dict(w=img.width, h=img.height, alpha=img.getextrema()[3][0] < 255)


if __name__ == '__main__':
    key = sys.stdin.buffer.read().decode('utf-8')
    if sys.argv[1] == 'upload':
        print(json.dumps(upload(key)))
    elif sys.argv[1] == 'design':
        from design import artwork
        artwork(json.loads(key)).save(sys.stdout.buffer, 'PNG', compress_level=2)
    else:
        from render import render
        render(json.loads(key), sys.argv[1])
