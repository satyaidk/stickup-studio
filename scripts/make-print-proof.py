"""Generate printer and cutter proof files from the production render pipeline."""
import argparse
from contextlib import chdir, redirect_stdout
from pathlib import Path
import sys
from tempfile import TemporaryDirectory

from PIL import Image, ImageDraw

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "services/image-service"))
from render import render


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("output", type=Path, help="A new directory for the proof files")
    parser.add_argument("--paper", choices=("a4", "letter"), default="a4")
    args = parser.parse_args()
    output = args.output.resolve()
    output.mkdir()
    width, height = (210, 297) if args.paper == "a4" else (215.9, 279.4)
    item = {
        "asset": {"id": "proof"}, "w": 50, "h": 50, "x": width / 2, "y": height / 2,
        "angle": 0, "crop": [0, 0, 0, 0], "border": 0, "color": "#ffffff",
        "smooth": False, "remove": False, "tolerance": 30, "strokes": [],
    }
    doc = {
        "ppi": 300, "paper": {"width": width, "height": height, "margin": 8},
        "items": [item],
    }
    with TemporaryDirectory(prefix="stickup-proof-") as source, chdir(source):
        art = Image.new("RGBA", (600, 600), "#1c55a7")
        draw = ImageDraw.Draw(art)
        draw.rectangle((100, 100, 499, 499), fill="#ffffff")
        draw.line((100, 300, 499, 300), fill="#1c55a7", width=12)
        draw.line((300, 100, 300, 499), fill="#1c55a7", width=12)
        art.save("proof.png")

        for filename, mode, options in [
            ("print-actual-size.pdf", "sheetPdf", {"registration": True}),
            ("inspect-bleed-and-spot.pdf", "sheetPdf", {"registration": True, "cutlines": True, "bleed": 1}),
            ("sticker-50mm.png", "single", {}),
        ]:
            with (output / filename).open("wb") as file:
                render({**doc, "pdfOptions": options}, mode, file)
        with (output / "cutter-outline.svg").open("w", encoding="utf-8") as file, redirect_stdout(file):
            render(doc, "sheetCut")


if __name__ == "__main__":
    main()
