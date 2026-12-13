#!/usr/bin/env python3
"""Generate a short XYOCK homepage film from the current README and latest GitHub Release."""

from __future__ import annotations

import hashlib
import json
import os
import re
import subprocess
import tempfile
import urllib.request
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

from PIL import Image, ImageDraw, ImageFilter, ImageFont

ROOT = Path(__file__).resolve().parents[1]
WIDTH, HEIGHT, FPS = 1280, 720, 24
SCENE_SECONDS = 4.0
TRANSITION_SECONDS = 0.55
OUTPUT = ROOT / "home-story.mp4"
POSTER = ROOT / "home-story-poster.jpg"
MANIFEST = ROOT / "home-story.json"


def fetch_latest_release(repo: str) -> dict[str, Any]:
    url = f"https://api.github.com/repos/{repo}/releases?per_page=20"
    request = urllib.request.Request(
        url,
        headers={
            "Accept": "application/vnd.github+json",
            "X-GitHub-Api-Version": "2022-11-28",
            "User-Agent": "XYOCK-home-story-generator",
            **({"Authorization": f"Bearer {os.environ['GH_TOKEN']}"} if os.getenv("GH_TOKEN") else {}),
        },
    )
    with urllib.request.urlopen(request, timeout=25) as response:
        releases = json.loads(response.read().decode("utf-8"))
    for release in releases:
        if not release.get("draft") and not release.get("prerelease"):
            return release
    return {}


def section_lines(markdown: str, heading: str) -> list[str]:
    lines = markdown.splitlines()
    start = None
    for index, line in enumerate(lines):
        if line.strip().lower() == heading.lower():
            start = index + 1
            break
    if start is None:
        return []
    result: list[str] = []
    for line in lines[start:]:
        if re.match(r"^#{1,3}\s", line):
            break
        result.append(line)
    return result


def extract_features(markdown: str) -> list[tuple[str, str]]:
    lines = section_lines(markdown, "## 주요 기능")
    if not lines:
        lines = section_lines(markdown, "## Features")
    features: list[tuple[str, str]] = []
    for line in lines:
        match = re.match(r"^\s*-\s+\*\*(.+?)\*\*\s*[—–:-]\s*(.+)$", line.strip())
        if match:
            title = re.sub(r"\s+", " ", match.group(1)).strip()
            description = re.sub(r"\s+", " ", match.group(2)).strip()
            features.append((title, description))
    if not features:
        return [
            ("AI 채팅", "질문하고 아이디어와 기술을 탐색해."),
            ("코드 지원", "여러 언어의 코드를 작성하고 이해해."),
            ("대화 맥락", "이전 대화를 이어서 작업해."),
            ("GitHub 도구", "프로젝트 작업 흐름을 연결해."),
        ]
    return features[:8]


def extract_release_highlights(body: str) -> list[str]:
    highlights: list[str] = []
    in_highlights = False
    for line in body.splitlines():
        if re.match(r"^###\s+Highlights\b", line.strip(), re.I):
            in_highlights = True
            continue
        if in_highlights and re.match(r"^#{2,3}\s+", line.strip()):
            break
        if in_highlights and line.strip().startswith("- "):
            text = re.sub(r"\s+", " ", line.strip()[2:]).strip()
            if text:
                highlights.append(text)
    return highlights[:4]


def load_font(size: int, bold: bool = False) -> ImageFont.FreeTypeFont | ImageFont.ImageFont:
    candidates = [
        "/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc" if bold else "/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc",
        "/usr/share/fonts/truetype/noto/NotoSansCJK-Bold.ttc" if bold else "/usr/share/fonts/truetype/noto/NotoSansCJK-Regular.ttc",
        "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf" if bold else "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf",
    ]
    for candidate in candidates:
        if Path(candidate).exists():
            return ImageFont.truetype(candidate, size=size)
    return ImageFont.load_default()


def rounded(draw: ImageDraw.ImageDraw, box: tuple[int, int, int, int], radius: int, fill: tuple[int, ...], outline: tuple[int, ...] | None = None, width: int = 1) -> None:
    draw.rounded_rectangle(box, radius=radius, fill=fill, outline=outline, width=width)


def wrap_text(draw: ImageDraw.ImageDraw, text: str, font: ImageFont.ImageFont, max_width: int) -> list[str]:
    words = re.split(r"\s+", text.strip())
    lines: list[str] = []
    current = ""
    for word in words:
        candidate = f"{current} {word}".strip()
        if current and draw.textlength(candidate, font=font) > max_width:
            lines.append(current)
            current = word
        else:
            current = candidate
    if current:
        lines.append(current)
    # Long Korean strings have no spaces: split those by character width.
    fixed: list[str] = []
    for line in lines:
        if draw.textlength(line, font=font) <= max_width:
            fixed.append(line)
            continue
        chunk = ""
        for char in line:
            if chunk and draw.textlength(chunk + char, font=font) > max_width:
                fixed.append(chunk)
                chunk = char
            else:
                chunk += char
        if chunk:
            fixed.append(chunk)
    return fixed


def draw_paragraph(draw: ImageDraw.ImageDraw, xy: tuple[int, int], text: str, font: ImageFont.ImageFont, fill: tuple[int, ...], max_width: int, line_gap: int = 12, max_lines: int = 3) -> int:
    x, y = xy
    lines = wrap_text(draw, text, font, max_width)[:max_lines]
    line_height = font.getbbox("가Ag")[3] - font.getbbox("가Ag")[1] + line_gap
    for line in lines:
        draw.text((x, y), line, font=font, fill=fill)
        y += line_height
    return y


def background(seed: int) -> Image.Image:
    image = Image.new("RGB", (WIDTH, HEIGHT))
    pixels = image.load()
    for y in range(HEIGHT):
        for x in range(WIDTH):
            glow = max(0.0, 1.0 - (((x - (870 + seed * 17)) / 900) ** 2 + ((y - 110) / 700) ** 2))
            bottom = max(0.0, 1.0 - (((x - 120) / 820) ** 2 + ((y - 780) / 620) ** 2))
            pixels[x, y] = (
                int(5 + glow * 4 + bottom * 2),
                int(9 + glow * 19 + bottom * 10),
                int(7 + glow * 12 + bottom * 8),
            )
    glow_layer = Image.new("RGBA", (WIDTH, HEIGHT), (0, 0, 0, 0))
    gd = ImageDraw.Draw(glow_layer)
    gd.ellipse((720, -260, 1320, 330), fill=(45, 150, 88, 58))
    gd.ellipse((-260, 430, 430, 1040), fill=(26, 90, 57, 38))
    glow_layer = glow_layer.filter(ImageFilter.GaussianBlur(92))
    image = Image.alpha_composite(image.convert("RGBA"), glow_layer)
    draw = ImageDraw.Draw(image)
    for x in range(80, WIDTH, 80):
        draw.line((x, 0, x, HEIGHT), fill=(105, 150, 120, 13), width=1)
    for y in range(80, HEIGHT, 80):
        draw.line((0, y, WIDTH, y), fill=(105, 150, 120, 13), width=1)
    for i in range(42):
        x = (i * 173 + seed * 71) % WIDTH
        y = (i * 97 + seed * 43) % HEIGHT
        r = 1 + (i % 3)
        draw.ellipse((x-r, y-r, x+r, y+r), fill=(145, 224, 168, 45 + (i % 4) * 13))
    return image.convert("RGB")


def draw_label(draw: ImageDraw.ImageDraw, text: str, x: int, y: int, font: ImageFont.ImageFont, color=(135, 208, 157)) -> None:
    draw.text((x, y), text.upper(), font=font, fill=color)


def build_scenes(tagline: str, features: list[tuple[str, str]], release: dict[str, Any], highlights: list[str], logo_path: Path) -> list[Image.Image]:
    regular = load_font(24)
    small = load_font(17)
    body = load_font(20)
    medium = load_font(31, True)
    title = load_font(68, True)
    hero_sub = load_font(29)
    label = load_font(15, True)
    scenes: list[Image.Image] = []

    # Scene 1 — brand opening.
    canvas = background(1).convert("RGBA")
    draw = ImageDraw.Draw(canvas)
    draw_label(draw, "A focused AI workspace", 112, 166, label)
    draw.text((108, 226), "XYOCK", font=title, fill=(244, 250, 246))
    draw_paragraph(draw, (114, 324), tagline, hero_sub, (187, 219, 197), 690, 14, 2)
    draw.line((114, 430, 610, 430), fill=(94, 171, 118, 190), width=2)
    draw.text((114, 460), "LEARN   ·   BUILD   ·   CREATE", font=regular, fill=(133, 190, 148))
    try:
        logo = Image.open(logo_path).convert("RGBA")
        logo.thumbnail((390, 390), Image.Resampling.LANCZOS)
        alpha = logo.getchannel("A")
        logo = logo.copy()
        logo.putalpha(alpha.point(lambda value: int(value * 0.93)))
        canvas.alpha_composite(logo, (780, 165))
    except Exception:
        rounded(draw, (824, 200, 1115, 491), 56, (17, 39, 26, 255), (77, 151, 99, 230), 3)
        draw.text((891, 305), "X", font=load_font(132, True), fill=(212, 247, 222))
    scenes.append(canvas.convert("RGB"))

    # Scene 2 + 3 — current capabilities from README.
    chunks = [features[:4], features[4:8]]
    for scene_index, chunk in enumerate(chunks, start=2):
        canvas = background(scene_index).convert("RGBA")
        draw = ImageDraw.Draw(canvas)
        draw_label(draw, "Inside XYOCK  /  README", 104, 78, label)
        draw.text((102, 118), "Made for the way you build.", font=medium, fill=(240, 248, 242))
        if not chunk:
            chunk = features[:4]
        card_positions = [(98, 214), (656, 214), (98, 422), (656, 422)]
        for item_index, (name, description) in enumerate(chunk):
            x, y = card_positions[item_index]
            rounded(draw, (x, y, x + 524, y + 170), 22, (13, 23, 17, 226), (52, 92, 65, 220), 2)
            rounded(draw, (x + 24, y + 28, x + 68, y + 72), 13, (28, 66, 41, 255), (71, 145, 91, 210), 1)
            draw.text((x + 36, y + 34), f"0{item_index + (scene_index-2)*4 + 1}", font=small, fill=(186, 237, 199))
            draw.text((x + 88, y + 29), name[:25], font=medium, fill=(227, 245, 232))
            draw_paragraph(draw, (x + 28, y + 92), description, body, (152, 177, 159), 465, 7, 2)
        scenes.append(canvas.convert("RGB"))

    # Scene 4 — newest published GitHub release.
    canvas = background(4).convert("RGBA")
    draw = ImageDraw.Draw(canvas)
    draw_label(draw, "Latest published release", 108, 85, label)
    release_name = str(release.get("name") or release.get("tag_name") or "XYOCK Update")
    tag = str(release.get("tag_name") or "")
    release_title = release_name.replace("✦", "").strip()
    draw.text((104, 137), release_title[:36], font=title, fill=(242, 250, 244))
    if tag and tag not in release_title:
        rounded(draw, (108, 238, 108 + int(draw.textlength(tag, font=medium)) + 40, 292), 16, (22, 59, 36, 245), (80, 169, 104, 220), 2)
        draw.text((128, 248), tag, font=medium, fill=(206, 244, 216))
    published = str(release.get("published_at") or "")[:10]
    if published:
        draw.text((108, 316), f"PUBLISHED  /  {published}", font=small, fill=(132, 169, 142))
    bullets = highlights or ["새로운 기능과 개선 사항을 README 및 공개 릴리스에서 확인해."]
    y = 382
    for index, text in enumerate(bullets[:3]):
        rounded(draw, (110, y + 4, 124, y + 18), 7, (99, 205, 128, 255))
        y = draw_paragraph(draw, (150, y), text, body, (211, 230, 216), 1000, 10, 2) + 16
    scenes.append(canvas.convert("RGB"))

    # Scene 5 — closing card.
    canvas = background(5).convert("RGBA")
    draw = ImageDraw.Draw(canvas)
    draw_label(draw, "Explore the latest XYOCK", 0, 170, label)
    draw.text((0, 222), "Learn. Build. Create.", font=title, fill=(244, 250, 246))
    draw.text((0, 327), "A workspace that grows with every release.", font=hero_sub, fill=(180, 216, 190))
    rounded(draw, (0, 432, 372, 498), 18, (24, 65, 40, 245), (92, 179, 116, 230), 2)
    draw.text((28, 449), "xyock.github.io/xyock", font=regular, fill=(222, 247, 229))
    scenes.append(canvas.convert("RGB"))
    return scenes


def main() -> None:
    repo = os.getenv("GITHUB_REPOSITORY", "xyock/xyock")
    korean_path = ROOT / "README.ko.md"
    english_path = ROOT / "README.md"
    korean = korean_path.read_text(encoding="utf-8")
    english = english_path.read_text(encoding="utf-8")
    source_text = korean + "\n" + english
    source_hash = hashlib.sha256(source_text.encode("utf-8")).hexdigest()

    release = fetch_latest_release(repo)
    features = extract_features(korean)
    highlights = extract_release_highlights(str(release.get("body") or ""))
    first_line = next((line.strip() for line in korean.splitlines() if line.strip().startswith("# ")), "# XYOCK")
    tagline = first_line[2:].split("—", 1)[-1].strip() if "—" in first_line else "AI로 배우고, 만들고, 성장하는 공간"
    scenes = build_scenes(tagline, features, release, highlights, ROOT / "logo.png")

    total_frames = int(SCENE_SECONDS * FPS * len(scenes))
    transition_frames = int(TRANSITION_SECONDS * FPS)
    temp_dir = Path(tempfile.mkdtemp(prefix="xyock-home-story-"))
    try:
        for frame_index in range(total_frames):
            scene_index = min(int(frame_index / (SCENE_SECONDS * FPS)), len(scenes) - 1)
            local_frame = frame_index - int(scene_index * SCENE_SECONDS * FPS)
            phase = local_frame / max(1, int(SCENE_SECONDS * FPS) - 1)
            current = scenes[scene_index]
            # Gentle camera drift keeps the typography reel alive without making it distracting.
            zoom = 1.0 + 0.018 * phase
            new_width, new_height = int(WIDTH * zoom), int(HEIGHT * zoom)
            frame = current.resize((new_width, new_height), Image.Resampling.LANCZOS)
            crop_x = max(0, (new_width - WIDTH) // 2 + int(5 * (phase - 0.5)))
            crop_y = max(0, (new_height - HEIGHT) // 2 + int(3 * (phase - 0.5)))
            frame = frame.crop((crop_x, crop_y, crop_x + WIDTH, crop_y + HEIGHT)).convert("RGBA")

            # A soft moving jade beam crosses the lower edge of each scene.
            beam = Image.new("RGBA", (WIDTH, HEIGHT), (0, 0, 0, 0))
            bd = ImageDraw.Draw(beam)
            beam_x = int(-220 + (WIDTH + 440) * ((phase + scene_index * 0.19) % 1.0))
            bd.ellipse((beam_x - 190, 600, beam_x + 190, 780), fill=(79, 191, 114, 27))
            beam = beam.filter(ImageFilter.GaussianBlur(58))
            frame = Image.alpha_composite(frame, beam)

            # Crossfade between scenes.
            if scene_index < len(scenes) - 1 and local_frame >= int(SCENE_SECONDS * FPS) - transition_frames:
                next_scene = scenes[scene_index + 1]
                mix = (local_frame - (int(SCENE_SECONDS * FPS) - transition_frames)) / transition_frames
                next_frame = next_scene.resize((new_width, new_height), Image.Resampling.LANCZOS)
                next_frame = next_frame.crop((crop_x, crop_y, crop_x + WIDTH, crop_y + HEIGHT)).convert("RGBA")
                frame = Image.blend(frame, next_frame, max(0.0, min(1.0, mix)))

            draw = ImageDraw.Draw(frame)
            draw.rounded_rectangle((92, HEIGHT - 38, WIDTH - 92, HEIGHT - 32), radius=3, fill=(80, 112, 88, 100))
            progress = (frame_index + 1) / total_frames
            draw.rounded_rectangle((92, HEIGHT - 38, 92 + int((WIDTH - 184) * progress), HEIGHT - 32), radius=3, fill=(118, 221, 151, 220))
            frame.convert("RGB").save(temp_dir / f"frame-{frame_index:05d}.jpg", quality=91, optimize=True)

        first_frame = Image.open(temp_dir / "frame-00000.jpg").convert("RGB")
        first_frame.save(POSTER, "JPEG", quality=90, optimize=True)

        subprocess.run(
            [
                "ffmpeg", "-y", "-loglevel", "error",
                "-framerate", str(FPS),
                "-i", str(temp_dir / "frame-%05d.jpg"),
                "-c:v", "libx264", "-preset", "medium", "-crf", "24",
                "-pix_fmt", "yuv420p", "-movflags", "+faststart",
                "-an", str(OUTPUT),
            ],
            check=True,
        )
    finally:
        for item in temp_dir.glob("*"):
            item.unlink(missing_ok=True)
        temp_dir.rmdir()

    manifest = {
        "generated_at": datetime.now(timezone.utc).isoformat(),
        "repository": repo,
        "readme_sha256": source_hash,
        "release": {
            "tag": release.get("tag_name"),
            "name": release.get("name"),
            "published_at": release.get("published_at"),
            "url": release.get("html_url"),
            "highlights": highlights,
        },
        "features": [{"title": name, "description": description} for name, description in features],
        "video": {"file": "home-story.mp4", "poster": "home-story-poster.jpg", "duration_seconds": round(len(scenes) * SCENE_SECONDS, 1), "width": WIDTH, "height": HEIGHT, "fps": FPS},
    }
    MANIFEST.write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"Generated {OUTPUT.name} ({OUTPUT.stat().st_size} bytes) from {len(features)} README features and release {release.get('tag_name') or 'unknown'}.")
    print(f"Generated {POSTER.name} and {MANIFEST.name}.")


if __name__ == "__main__":
    main()
