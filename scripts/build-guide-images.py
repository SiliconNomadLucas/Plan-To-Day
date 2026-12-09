"""Builds the small WebP screenshots inlined into the quick guide.

The source of truth stays `docs/images/readme/<lang>/` (the PNGs used by the
README). This script downscales a subset of them so the plugin bundle only grows
by a few hundred kilobytes. Run it from the repository root:

    python scripts/build-guide-images.py
"""

from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
SOURCE = ROOT / "docs" / "images" / "readme"
TARGET = ROOT / "assets" / "guide"
WIDTH = 640
QUALITY = 75

# Ordered: the file names double as the image ids used by the guide steps.
IMAGES = [
    "my-day-hourly-tasks",
    "my-day-add-weekly-tasks",
    "plan-life-goals-by-age",
    "plan-year-split-goal-into-quarters",
    "schedule-week-timeline",
    "statistics-week",
    "custom-list-edit-name-icon-tags",
]


def main() -> None:
    for language in ("zh", "en"):
        target = TARGET / language
        target.mkdir(parents=True, exist_ok=True)
        for name in IMAGES:
            source = SOURCE / language / f"{name}.png"
            if not source.exists():
                raise SystemExit(f"missing source image: {source}")
            with Image.open(source) as image:
                image = image.convert("RGB")
                height = round(image.height * WIDTH / image.width)
                resized = image.resize((WIDTH, height), Image.LANCZOS)
                destination = target / f"{name}.webp"
                resized.save(destination, "WEBP", quality=QUALITY, method=6)
            print(f"{destination.relative_to(ROOT)} {destination.stat().st_size // 1024} KB")


if __name__ == "__main__":
    main()
