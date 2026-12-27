"""Place raster artwork and optional vector marks in physical PDF coordinates."""
from io import BytesIO

import numpy as np
from PIL import Image
from reportlab.lib.colors import CMYKColorSep
from reportlab.lib.utils import ImageReader
from reportlab.pdfgen.canvas import Canvas

POINTS_PER_MM = 72 / 25.4


def pdf_canvas(output, dimensions):
    return Canvas(output, pagesize=tuple(mm * POINTS_PER_MM for mm in dimensions),
                  pageCompression=1)


def add_page(pdf, art, dimensions, cutlines, registration):
    page_w, page_h = (mm * POINTS_PER_MM for mm in dimensions)
    # Use the same raster-to-page scaling for the artwork and its vector paths.
    scale_x, scale_y = page_w / art.width, page_h / art.height
    white = Image.new('RGB', art.size, 'white')
    white.paste(art, mask=art.getchannel('A'))
    encoded = BytesIO()
    white.save(encoded, 'JPEG', quality=95)
    encoded.seek(0)
    pdf.drawImage(ImageReader(encoded), 0, 0, page_w, page_h)

    if cutlines:
        pdf.setStrokeColor(CMYKColorSep(0, 1, 0, 0, spotName='CutContour'))
        pdf.setLineWidth(.1 * POINTS_PER_MM)
        pdf.setLineJoin(1)
        for curve, left, top in cutlines:
            points, first, second, ends = curve

            def convert(p):
                return (p[0] + left) * scale_x, page_h - (p[1] + top) * scale_y

            path = pdf.beginPath()
            path.moveTo(*convert(points[0]))
            for start, a, b, end in zip(points, first, second, ends):
                if np.array_equal(start, a) and np.array_equal(end, b):
                    path.lineTo(*convert(end))
                else:
                    path.curveTo(*convert(a), *convert(b), *convert(end))
            path.close()
            pdf.drawPath(path, stroke=1, fill=0)

    if registration:
        # Generic corner marks occupy the reserved 6 mm margin.
        inset, arm = 2 * POINTS_PER_MM, 3 * POINTS_PER_MM
        pdf.setStrokeColorRGB(0, 0, 0)
        pdf.setLineWidth(.3 * POINTS_PER_MM)
        for x, horizontal in ((inset, 1), (page_w - inset, -1)):
            for y, vertical in ((inset, 1), (page_h - inset, -1)):
                path = pdf.beginPath()
                path.moveTo(x + horizontal * arm, y)
                path.lineTo(x, y)
                path.lineTo(x, y + vertical * arm)
                pdf.drawPath(path, stroke=1, fill=0)
    pdf.showPage()
