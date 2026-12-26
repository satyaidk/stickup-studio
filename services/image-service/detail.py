"""Contrast recovery on masked artwork. Never sample hidden RGB in transparent pixels."""
import cv2
import numpy as np


def restore(source, alpha, noise, sharp, deblur, radius, graphics):
    # Extend visible colors before smoothing to avoid a fringe at cut edges.
    missing = alpha == 0
    if missing.all():
        return source
    if missing.any():
        _, labels = cv2.distanceTransformWithLabels(
            missing.astype('uint8'), cv2.DIST_L2, 5, labelType=cv2.DIST_LABEL_PIXEL)
        source = source.copy()
        source[missing] = source[~missing][labels[missing]-1]

    if noise:
        source = cv2.bilateralFilter(source, 7, 8+noise*62, 1+noise*3)
        if graphics:
            source = cv2.bilateralFilter(source, 5, 5+noise*45, 2)

    def blur(channel):
        return cv2.GaussianBlur(channel, (0, 0), radius)

    # Artwork benefits from per-channel recovery on saturated color boundaries.
    # Photos use luminance to limit color shifts in skin tones.
    base = (source if graphics else cv2.cvtColor(source, cv2.COLOR_RGB2GRAY)).astype(np.float32)
    recovered = base.copy()
    if deblur:
        # Damped Richardson-Lucy iterations with a symmetric Gaussian PSF.
        observed = base + 4
        estimate = observed.copy()
        for _ in range(5):
            residual = observed / np.maximum(blur(estimate), 1)
            estimate *= blur(np.clip(residual, .5, 2))
            np.clip(estimate, 4, 259, out=estimate)
        recovered += deblur * (estimate - observed)
    if sharp:
        detail = recovered - blur(recovered)
        recovered += np.sign(detail) * np.clip(np.abs(detail)-2, 0, 36) * sharp * 2.1

    # Limit overshoot using the original local extrema, not global contrast.
    kernel = np.ones((5, 5), np.uint8)
    low, high = cv2.erode(base, kernel), cv2.dilate(base, kernel)
    # A narrow printed stroke may have no fully dark center left after blur.
    # Permit recovery there while limiting overshoot in smooth backgrounds.
    slack = 2 if graphics else 5
    # Only relax the clamp on isolated strokes, never on a broad step edge.
    dark = cv2.morphologyEx(base, cv2.MORPH_BLACKHAT, kernel)
    light = cv2.morphologyEx(base, cv2.MORPH_TOPHAT, kernel)
    bounded = np.clip(recovered, low-slack-np.minimum(48, dark)*deblur,
                      high+slack+np.minimum(48, light)*deblur)
    rgb = bounded if graphics else source + (bounded - base)[..., None]
    return np.clip(np.rint(rgb), 0, 255).astype('uint8')
