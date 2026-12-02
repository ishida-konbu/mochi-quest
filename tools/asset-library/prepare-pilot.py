"""Prepare an isolated CC0 trial; Pillow is a development-only dependency."""
import hashlib
import json
import math
import shutil
import sys
from pathlib import Path
from PIL import Image, ImageChops, __version__, features

def digest(data):
    return hashlib.sha256(data).hexdigest()

def prepare(source):
    directory = Path(source).resolve(strict=True)
    repo = Path(__file__).resolve().parents[2]
    if directory == repo or repo in directory.parents:
        raise ValueError("Input must be outside checkout")
    receipt = json.loads((directory / "receipt.json").read_text())
    if (receipt.get("provider") != "Poly Haven" or
            receipt.get("id") not in ("hinoki_planks", "japanese_cedar_planks") or
            receipt.get("license") != "CC0-1.0" or receipt.get("resolution") != "1k" or
            len(receipt.get("files", [])) != 3):
        raise ValueError("Invalid pilot receipt")
    if not features.check("webp"):
        raise ValueError("Pillow build has no WebP support")
    out = directory / "prepared"
    out.mkdir()
    try:
        records = []
        dimensions = None
        for role in ("baseColor", "normal", "roughness"):
            candidates = [x for x in receipt["files"] if x["role"] == role]
            if len(candidates) != 1:
                raise ValueError("Missing or duplicate map: " + role)
            entry = candidates[0]
            if entry["ext"] not in ("jpg", "png") or entry["name"] != role + "." + entry["ext"]:
                raise ValueError("Invalid input name")
            file = directory / entry["name"]
            if file.is_symlink() or file.stat().st_size > 8 * 1024 * 1024:
                raise ValueError("Unsafe or oversized source")
            data = file.read_bytes()
            if len(data) != entry["size"] or digest(data) != entry["sha256"]:
                raise ValueError("Intake hash mismatch")
            with Image.open(file) as image:
                if image.format not in ("JPEG", "PNG") or max(image.size) > 1024 or min(image.size) < 1:
                    raise ValueError("Unexpected 1k image")
                if dimensions is not None and image.size != dimensions:
                    raise ValueError("Map sizes differ")
                dimensions = image.size
                rgb = image.convert("RGB")
            # Remove embedded metadata, keep decoded sample values.
            rgb.info.clear()
            lossless = role != "baseColor"
            name = role + ".webp"
            output = out / name
            rgb.save(output, format="WEBP", lossless=lossless, quality=100 if lossless else 86, method=6)
            with Image.open(output) as image:
                decoded = image.convert("RGB")
            if decoded.size != rgb.size:
                raise ValueError("Output dimensions mismatch")
            identical = rgb.tobytes() == decoded.tobytes()
            if lossless and not identical:
                raise ValueError(role + " decoded data pixels changed")
            hist = ImageChops.difference(rgb, decoded).histogram()
            mse = sum((i % 256)**2 * n for i, n in enumerate(hist)) / (rgb.width * rgb.height * 3)
            result = output.read_bytes()
            records.append({"role": role, "name": name, "width": rgb.width, "height": rgb.height,
                "bytes": len(result), "sha256": digest(result), "sourceBytes": len(data),
                "sourceSha256": entry["sha256"], "lossless": lossless, "decodedIdentical": identical,
                "psnrDb": None if mse == 0 else round(10 * math.log10(255**2 / mse), 2),
                "colorSpace": "sRGB" if role == "baseColor" else "linear-data"})
        result = {k: receipt[k] for k in ("source", "id", "title", "authors", "widthM", "license", "licenseUrl")}
        result.update(tool="Pillow " + __version__ + " / libwebp " + str(features.version("webp")),
                      sourceAcquiredAt=receipt["acquiredAt"], files=records,
                      rights="pending", visual="unreviewed", release="blocked")
        (out / "receipt.json").write_text(json.dumps(result, indent=2) + "\n")
        print(json.dumps(result, indent=2))
    except Exception:
        shutil.rmtree(out)
        raise

if __name__ == "__main__":
    if len(sys.argv) != 2:
        sys.exit("Usage: python3 tools/asset-library/prepare-pilot.py <intake-directory-outside-repo>")
    prepare(sys.argv[1])
