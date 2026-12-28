#!/usr/bin/env python3
"""Render real CLI logs captured on a GitHub Actions runner into terminal-style PNGs."""

import json
import re
import sys
import textwrap
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parent.parent

WIDTH = 1600
PAD = 36
TERMINAL_PAD = 26
LINE_HEIGHT = 27
MONO_SIZE = 17
TITLE_SIZE = 34
SUBTITLE_SIZE = 18
WRAP = 128

BG = "#07111f"
FRAME = "#0b0f14"
TITLEBAR = "#1b1f27"
BORDER = "#293344"
TEXT = "#d6e0ed"
MUTED = "#8ea2bd"
ACCENT = "#8fc7ff"
GREEN = "#7ee2a8"
RED = "#ff8c9b"
WHITE = "#f8fafc"
YELLOW = "#fde68a"


def first_existing(paths):
    for path in paths:
        if Path(path).exists():
            return path
    raise FileNotFoundError(f"None of the fonts exists: {paths}")


MONO = first_existing(
    [
        "/usr/share/fonts/truetype/dejavu/DejaVuSansMono.ttf",
        "/usr/share/fonts/truetype/liberation2/LiberationMono-Regular.ttf",
        "C:/Windows/Fonts/consola.ttf",
    ]
)
MONO_BOLD = first_existing(
    [
        "/usr/share/fonts/truetype/dejavu/DejaVuSansMono-Bold.ttf",
        "/usr/share/fonts/truetype/liberation2/LiberationMono-Bold.ttf",
        "C:/Windows/Fonts/consolab.ttf",
    ]
)
SANS_BOLD = first_existing(
    [
        "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf",
        "/usr/share/fonts/truetype/liberation2/LiberationSans-Bold.ttf",
        "C:/Windows/Fonts/segoeuib.ttf",
    ]
)
SANS = first_existing(
    [
        "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf",
        "/usr/share/fonts/truetype/liberation2/LiberationSans-Regular.ttf",
        "C:/Windows/Fonts/segoeui.ttf",
    ]
)


def line_color(line):
    stripped = line.strip()
    if stripped.startswith("==="):
        return ACCENT
    if stripped.startswith("$ "):
        return WHITE
    if any(
        word in stripped
        for word in ("Exit code: 0", "HTTP/1.1 200", "status\":\"ok", "Successfully", "pass 11")
    ):
        return GREEN
    if any(word in stripped for word in ("Exit code: 1", "ERROR", "Error", "Traceback")):
        return RED
    if "appuser" in stripped or "Получено товаров" in stripped:
        return YELLOW
    return TEXT


def wrap_line(line, width):
    if len(line) <= width:
        return [line]
    return textwrap.wrap(
        line,
        width=width,
        replace_whitespace=False,
        drop_whitespace=False,
        break_long_words=True,
        break_on_hyphens=False,
    ) or [""]


def draw_text_wrapped(draw, text, font, x, y, max_width, fill, line_height):
    words = text.split()
    lines = []
    current = ""
    for word in words:
        candidate = f"{current} {word}".strip()
        if draw.textlength(candidate, font=font) <= max_width:
            current = candidate
        else:
            if current:
                lines.append(current)
            current = word
    if current:
        lines.append(current)
    for index, line in enumerate(lines):
        draw.text((x, y + index * line_height), line, font=font, fill=fill)
    return y + len(lines) * line_height


def render(slide):
    log_path = ROOT / slide["log"]
    if not log_path.exists():
        print(f"skip (missing log): {log_path}")
        return
    raw_lines = log_path.read_text(encoding="utf-8", errors="replace").replace("\r\n", "\n").split("\n")
    while raw_lines and not raw_lines[-1].strip():
        raw_lines.pop()

    mono = ImageFont.truetype(MONO, MONO_SIZE)
    mono_bold = ImageFont.truetype(MONO_BOLD, MONO_SIZE)
    title_font = ImageFont.truetype(SANS_BOLD, TITLE_SIZE)
    subtitle_font = ImageFont.truetype(SANS, SUBTITLE_SIZE)
    eyebrow_font = ImageFont.truetype(SANS_BOLD, 15)
    tab_font = ImageFont.truetype(SANS, 15)
    small_font = ImageFont.truetype(SANS, 14)

    measure = Image.new("RGB", (10, 10))
    measure_draw = ImageDraw.Draw(measure)
    terminal_width = WIDTH - 2 * PAD
    text_width = terminal_width - 2 * TERMINAL_PAD
    wrapped = []
    for raw in raw_lines:
        clean_raw = re.sub(r"\x1b\[[0-?]*[ -/]*[@-~]", "", raw.rstrip())
        for part in wrap_line(clean_raw, WRAP):
            wrapped.append((part, line_color(clean_raw)))

    header_top = 32
    title_y = header_top + 29
    subtitle_y = header_top + 82
    subtitle_bottom = draw_text_wrapped(
        measure_draw,
        slide["subtitle"],
        subtitle_font,
        PAD,
        subtitle_y,
        WIDTH - 2 * PAD,
        "#c5d4ec",
        25,
    )
    terminal_top = subtitle_bottom + 22
    titlebar_height = 48
    body_top = terminal_top + titlebar_height + 22
    terminal_height = titlebar_height + 22 + len(wrapped) * LINE_HEIGHT + 20
    height = body_top + len(wrapped) * LINE_HEIGHT + 48 + 28

    image = Image.new("RGB", (WIDTH, height), BG)
    draw = ImageDraw.Draw(image)
    draw.text((PAD, header_top), slide["eyebrow"].upper(), font=eyebrow_font, fill="#9ec2ff")
    draw.text((PAD, title_y), slide["title"], font=title_font, fill=WHITE)
    draw_text_wrapped(
        draw,
        slide["subtitle"],
        subtitle_font,
        PAD,
        subtitle_y,
        WIDTH - 2 * PAD,
        "#c5d4ec",
        25,
    )

    draw.rounded_rectangle(
        (PAD, terminal_top, WIDTH - PAD, terminal_top + terminal_height),
        radius=15,
        fill=FRAME,
        outline=BORDER,
        width=2,
    )
    draw.rounded_rectangle(
        (PAD, terminal_top, WIDTH - PAD, terminal_top + titlebar_height),
        radius=15,
        fill=TITLEBAR,
    )
    draw.rectangle(
        (PAD + 1, terminal_top + 26, WIDTH - PAD - 1, terminal_top + titlebar_height),
        fill=TITLEBAR,
    )
    draw.line(
        (PAD + 1, terminal_top + titlebar_height, WIDTH - PAD - 1, terminal_top + titlebar_height),
        fill="#2b3340",
    )
    dots = [("#ff5f57", PAD + 22), ("#ffbd2e", PAD + 43), ("#28c840", PAD + 64)]
    for color, x in dots:
        draw.ellipse((x, terminal_top + 18, x + 13, terminal_top + 31), fill=color)
    draw.text(
        (PAD + 94, terminal_top + 14),
        "GitHub Actions  ·  ubuntu-latest  ·  Docker Engine",
        font=tab_font,
        fill="#d6e0ed",
    )

    y = body_top
    for text, color in wrapped:
        font = mono_bold if text.strip().startswith("$ ") else mono
        draw.text((PAD + TERMINAL_PAD, y), text, font=font, fill=color)
        y += LINE_HEIGHT

    footer_y = terminal_top + terminal_height + 18
    draw.text(
        (PAD, footer_y),
        "Фактический вывод команд Docker на GitHub-hosted runner · 28.12.2026",
        font=small_font,
        fill=MUTED,
    )

    out_path = ROOT / slide["out"]
    out_path.parent.mkdir(parents=True, exist_ok=True)
    image.save(out_path, "PNG", optimize=True)
    print(f"saved {out_path} ({WIDTH}x{height})")


def main():
    spec_path = Path(sys.argv[1]) if len(sys.argv) > 1 else ROOT / "ci" / "spec.json"
    slides = json.loads(spec_path.read_text(encoding="utf-8-sig"))
    for slide in slides:
        render(slide)


if __name__ == "__main__":
    main()
