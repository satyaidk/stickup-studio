import cv2
import numpy as np
from PIL import Image
from enhance import enhance


def test_noise_and_alpha():
    rng = np.random.default_rng(24)
    pixels = rng.normal(120, 9, (576, 160, 4)).astype('uint8')
    pixels[:, :, 3] = 255
    pixels[:, :10, 3] = 0
    image = Image.fromarray(pixels)
    assert enhance(image, None) is image
    assert enhance(image, dict(noise=0, sharp=0)) is image
    clean = np.array(enhance(image, dict(noise=65, sharp=20)))
    assert clean[:, 20:, 0].std() < pixels[:, 20:, 0].std()*.65
    assert np.array_equal(clean[:, :, 3], pixels[:, :, 3])
    assert np.array_equal(pixels, np.asarray(image))


def test_soft_edge_contrast():
    pixels = np.full((60, 120, 3), 40, dtype='uint8')
    pixels[:, 60:] = 210
    soft = cv2.GaussianBlur(pixels, (9, 9), 1.5)
    image = Image.fromarray(soft).convert('RGBA')
    out = np.array(enhance(image, dict(noise=0, sharp=70)))
    assert out[30, 61, 0] - out[30, 58, 0] > soft[30, 61, 0] - soft[30, 58, 0]

def test_deblur_small_transparent_lettering():
    reference = np.full((40, 120, 3), 230, dtype='uint8')
    reference[:, 15:100:8] = 20
    blurred = cv2.GaussianBlur(reference, (7, 7), .9)
    pixels = np.zeros((40,120,4), dtype='uint8')
    pixels[17:23,:,:3] = blurred[17:23]
    pixels[17:23,:,3] = 255
    settings = dict(noise=0, sharp=30, radius=.9, graphics=True, deblur=85)
    out = np.array(enhance(Image.fromarray(pixels), settings))
    assert np.array_equal(out[:,:,3], pixels[:,:,3])
    def mse(rgb):
        return np.mean((rgb[17:23,:,:3].astype(float)-reference[17:23])**2)
    assert mse(out) < mse(pixels)
    assert out[17, 15, 0] < pixels[17, 15, 0]
