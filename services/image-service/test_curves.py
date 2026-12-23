import cv2
import numpy as np
from PIL import Image, ImageDraw
from curves import border_distance, curves, path_data, preview_paths


def test_round_cutline_has_closed_cubics_and_follows_circle():
    art = Image.new('RGBA', (321, 321))
    ImageDraw.Draw(art).ellipse((30, 30, 290, 290), fill='black')
    data = path_data(next(curves(art, 12)))
    assert data.startswith('M') and 'C' in data and data.endswith(' Z')
    samples = preview_paths(art, 12, True)[0][:, 0] / 16
    radii = np.linalg.norm(samples - 160, axis=1)
    assert np.max(abs(radii - 130)) < 2


def test_square_keeps_corners_and_disconnected_paths():
    art = Image.new('RGBA', (320, 160))
    draw = ImageDraw.Draw(art)
    draw.rectangle((0, 0, 119, 159), 'black')
    draw.rectangle((200, 0, 319, 159), 'black')
    paths = [path_data(c) for c in curves(art, 12)]
    assert len(paths) == 2 and all('C' not in p for p in paths)


def test_pixelated_input_has_less_offset_ripple():
    mask = np.zeros((41, 41), np.uint8)
    cv2.circle(mask, (20, 20), 12, 255, -1)
    alpha = cv2.resize(mask, (410, 410), interpolation=cv2.INTER_NEAREST)
    def variation(smooth):
        distance = border_distance(alpha, 28, 45, smooth)
        y, x = np.where(abs(distance-45) < .6)
        assert len(x) > 300
        return np.std(np.hypot(x-204.5, y-204.5))
    assert variation(True) < variation(False)
