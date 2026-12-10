"""Pack transparent Blender renders into the homepage's WebP assets (requires Pillow)."""

import argparse
from pathlib import Path

from PIL import Image

# Canvas reads the 36 frames row by row from this 6 × 6 square atlas.
COLUMNS = 6
TILE = 192


def pack(renders, assets):
    atlas = Image.new("RGBA", (COLUMNS * TILE, COLUMNS * TILE))
    for index in range(COLUMNS ** 2):
        with Image.open(renders / f"frame-{index:02}.png") as frame:
            assert frame.mode == "RGBA" and frame.size == (TILE, TILE), frame.filename
            x0, y0, x1, y1 = frame.getchannel("A").getbbox()
            assert 0 < x0 < x1 < TILE and 0 < y0 < y1 < TILE, f"Clipped craft in {frame.filename}"
            atlas.paste(frame, (index % COLUMNS * TILE, index // COLUMNS * TILE))
            if index == 0:
                frame.save(assets / "tinkering-free-flier.webp", quality=88, method=6)
    atlas.save(assets / "tinkering-free-flier-motion.webp", quality=83, method=6)
    with Image.open(renders / "detail.png") as detail:
        x0, y0, x1, y1 = detail.getchannel("A").getbbox()
        assert 0 < x0 < x1 < detail.width and 0 < y0 < y1 < detail.height, "Clipped detail render"
        detail.save(assets / "tinkering-free-flier-detail.webp", quality=89, method=6)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("renders", type=Path)
    parser.add_argument("assets", type=Path)
    args = parser.parse_args()
    pack(args.renders, args.assets)
