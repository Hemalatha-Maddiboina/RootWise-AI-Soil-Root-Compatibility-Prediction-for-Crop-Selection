"""
Computer-vision soil and root-zone image analyzer for RootWise AI.
Uses Pillow and NumPy to extract color-space, moisture-reflectance,
organic-humus, iron-redness, vegetation/root-cover, and texture metrics
from directly captured camera frames or uploaded field photos.
"""
from __future__ import annotations

import base64
import io
import uuid
from pathlib import Path
from typing import Any, Dict, Tuple

import numpy as np
from PIL import Image

BASE_DIR = Path(__file__).resolve().parent
CAPTURES_DIR = BASE_DIR / "media" / "captures"
CAPTURES_DIR.mkdir(parents=True, exist_ok=True)


def decode_image_payload(image_base64: str | None = None, file_bytes: bytes | None = None) -> Tuple[Image.Image, str]:
    """Decode base64 data URL or uploaded file bytes into an RGB PIL Image and save it."""
    if file_bytes is not None:
        img = Image.open(io.BytesIO(file_bytes)).convert("RGB")
    elif image_base64:
        raw = image_base64.strip()
        if "," in raw and raw.startswith("data:image"):
            raw = raw.split(",", 1)[1]
        img_bytes = base64.b64decode(raw)
        img = Image.open(io.BytesIO(img_bytes)).convert("RGB")
    else:
        raise ValueError("Provide either a captured camera frame (image_base64) or an image file.")

    filename = f"capture_{uuid.uuid4().hex[:12]}.jpg"
    save_path = CAPTURES_DIR / filename
    # Resize large camera frames neatly while preserving aspect ratio for fast analysis & storage
    img_copy = img.copy()
    img_copy.thumbnail((960, 720))
    img_copy.save(save_path, format="JPEG", quality=88)
    return img_copy, filename


def analyze_soil_root_image(img: Image.Image) -> Dict[str, Any]:
    """
    Extract quantitative visual indicators from a soil / root-zone image:
    - RGB / HSV statistics
    - Dark humus & surface moisture reflectance cue
    - Iron-oxide redness index (distinguishes Red soils)
    - Excess Green (ExG) index for root-crown / foliage presence
    - Gradient edge roughness (distinguishes coarse Sandy vs smooth Clay/Silty)
    """
    arr = np.asarray(img.resize((256, 256)), dtype=np.float32) / 255.0
    r = arr[:, :, 0]
    g = arr[:, :, 1]
    b = arr[:, :, 2]

    mean_r = float(r.mean())
    mean_g = float(g.mean())
    mean_b = float(b.mean())
    brightness = float((0.299 * r + 0.587 * g + 0.114 * b).mean())

    # HSV-derived saturation
    cmax = np.maximum(np.maximum(r, g), b)
    cmin = np.minimum(np.minimum(r, g), b)
    delta = cmax - cmin
    saturation = float(np.where(cmax > 1e-6, delta / np.maximum(cmax, 1e-6), 0.0).mean())

    # Agronomic color indices
    denom = np.maximum(r + g + b, 1e-5)
    redness_index = float(((r - g) / denom).mean())
    dark_humus_index = float(max(0.0, 1.0 - brightness) * (1.0 - min(saturation, 0.7)))

    # Excess Green Index (ExG = 2G - R - B) to detect green crop/root-crown pixels
    exg = 2.0 * g - r - b
    green_mask = exg > 0.08
    green_cover_pct = round(float(green_mask.mean()) * 100.0, 2)

    # Focus soil color analysis on non-green pixels when vegetation is moderate
    soil_mask = ~green_mask
    if soil_mask.mean() > 0.25:
        s_r = float(r[soil_mask].mean())
        s_g = float(g[soil_mask].mean())
        s_b = float(b[soil_mask].mean())
        s_bright = float((0.299 * r[soil_mask] + 0.587 * g[soil_mask] + 0.114 * b[soil_mask]).mean())
        s_red = float(((r[soil_mask] - g[soil_mask]) / np.maximum(r[soil_mask] + g[soil_mask] + b[soil_mask], 1e-5)).mean())
    else:
        s_r, s_g, s_b, s_bright, s_red = mean_r, mean_g, mean_b, brightness, redness_index

    # Texture roughness via spatial gradient magnitude on luminance
    lum = 0.299 * r + 0.587 * g + 0.114 * b
    gy, gx = np.gradient(lum)
    texture_roughness = float(np.sqrt(gx ** 2 + gy ** 2).mean())

    # Map CV measurements to the 8 dataset Soil_Type classes transparently
    if s_bright < 0.28 and s_red < 0.08:
        suggested_soil_type = "Black"
        soil_reason = "Low surface luminance and neutral dark tone align with organic/humus-rich Black soil."
    elif s_red >= 0.085 and s_r > s_b + 0.08:
        suggested_soil_type = "Red"
        soil_reason = "Elevated iron-oxide redness index (R - G) indicates Red / lateritic soil."
    elif s_bright >= 0.54 and texture_roughness >= 0.035:
        suggested_soil_type = "Sandy"
        soil_reason = "High albedo/brightness combined with coarse surface texture indicates Sandy soil."
    elif s_bright >= 0.44 and texture_roughness >= 0.025:
        suggested_soil_type = "Sandy loam"
        soil_reason = "Moderately bright granular reflectance indicates Sandy loam."
    elif texture_roughness < 0.020 and s_bright < 0.42:
        suggested_soil_type = "Clay"
        soil_reason = "Smooth fine-grained surface gradient and darker tone align with Clay soil."
    elif texture_roughness < 0.026 and s_bright >= 0.42:
        suggested_soil_type = "Silty"
        soil_reason = "Smooth uniform fine-particle texture with moderate brightness aligns with Silty soil."
    elif s_bright < 0.38:
        suggested_soil_type = "Clay loam"
        soil_reason = "Medium-dark balanced texture gradient aligns with Clay loam."
    else:
        suggested_soil_type = "Loamy"
        soil_reason = "Balanced luminance, organic tone, and aggregate texture align with Loamy soil."

    # Visual surface moisture cue (darker soil tone lowers reflectance)
    if s_bright < 0.26:
        moisture_cue = "Wet / High Surface Moisture"
        estimated_surface_moisture = 68.0
    elif s_bright < 0.42:
        moisture_cue = "Moist Surface"
        estimated_surface_moisture = 48.0
    else:
        moisture_cue = "Dry / Low Surface Moisture"
        estimated_surface_moisture = 26.0

    organic_tone = (
        "Humus-Rich Dark Tone"
        if dark_humus_index > 0.45
        else ("Moderate Organic Tone" if dark_humus_index > 0.28 else "Light / Mineral Tone")
    )

    return {
        "suggested_soil_type": suggested_soil_type,
        "soil_classification_reason": soil_reason,
        "visual_moisture_cue": moisture_cue,
        "estimated_surface_moisture_pct": estimated_surface_moisture,
        "organic_tone_cue": organic_tone,
        "metrics": {
            "mean_rgb": [round(mean_r * 255, 1), round(mean_g * 255, 1), round(mean_b * 255, 1)],
            "brightness_pct": round(brightness * 100.0, 1),
            "saturation_pct": round(saturation * 100.0, 1),
            "redness_index": round(redness_index, 4),
            "dark_humus_index": round(dark_humus_index, 4),
            "green_cover_pct": green_cover_pct,
            "texture_roughness": round(texture_roughness, 4),
        },
        "cv_disclaimer": (
            "Visual analysis derives soil texture, surface moisture reflectance, and green root-zone cover "
            "from camera pixels; chemical NPK, pH, EC, and rainfall come from IoT sensors or manual inputs."
        ),
    }
