#!/usr/bin/env python3
"""Syntax-check inline JavaScript in XYOCK's standalone HTML pages."""
from __future__ import annotations

import re
import subprocess
import sys
import tempfile
from pathlib import Path
from urllib.parse import unquote, urlsplit

ROOT = Path(__file__).resolve().parents[1]
HTML_FILES = (
    ROOT / "index.html", ROOT / "xyock.html", ROOT / "download.html",
    ROOT / "api" / "index.html", ROOT / "developers" / "account" / "login" / "index.html",
    ROOT / "public" / "index.html", ROOT / "public" / "xyock.html", ROOT / "public" / "download.html",
    ROOT / "public" / "api" / "index.html",
    ROOT / "public" / "developers" / "account" / "login" / "index.html",
)
SCRIPT_RE = re.compile(r"<script\b(?P<attrs>[^>]*)>(?P<source>[\s\S]*?)</script\s*>", re.IGNORECASE)
TYPE_RE = re.compile(r"""\btype\s*=\s*["']([^"']+)["']""", re.IGNORECASE)
SRC_RE = re.compile(r"""\bsrc\s*=""", re.IGNORECASE)
RESOURCE_RE = re.compile(
    r"""\b(?:src|href|poster)\s*=\s*["']([^"']+)["']""",
    re.IGNORECASE,
)
RESOURCE_EXTENSIONS = {
    ".html", ".css", ".js", ".mjs", ".json", ".webmanifest",
    ".png", ".jpg", ".jpeg", ".webp", ".svg", ".ico", ".mp4",
    ".woff", ".woff2", ".ttf", ".xml",
}

JS_TYPES = {
    "",
    "module",
    "text/javascript",
    "application/javascript",
    "text/ecmascript",
    "application/ecmascript",
}


def check_local_resources(html_file: Path, html: str) -> int:
    """Verify quoted local HTML resources exist in the same deployment root."""
    site_root = ROOT / "public" if "public" in html_file.parts else ROOT
    failures = 0
    for match in RESOURCE_RE.finditer(html):
        value = match.group(1).strip()
        if not value or value.startswith("#"):
            continue
        parsed = urlsplit(value)
        if parsed.scheme or parsed.netloc or not parsed.path:
            continue
        resource_path = unquote(parsed.path)
        if Path(resource_path).suffix.lower() not in RESOURCE_EXTENSIONS:
            continue
        candidate = (
            site_root / resource_path.lstrip("/")
            if resource_path.startswith("/")
            else html_file.parent / resource_path
        ).resolve()
        try:
            candidate.relative_to(site_root.resolve())
        except ValueError:
            failures += 1
            print(
                f"Resource escapes deployment root in {html_file.relative_to(ROOT)}: {value}",
                file=sys.stderr,
            )
            continue
        if candidate.is_dir():
            candidate = candidate / "index.html"
        if not candidate.is_file():
            failures += 1
            print(
                f"Missing local resource in {html_file.relative_to(ROOT)}: {value}",
                file=sys.stderr,
            )
    return failures

def main() -> int:
    failures = 0
    checked = 0
    with tempfile.TemporaryDirectory(prefix="xyock-js-check-") as tmp:
        temp_dir = Path(tmp)
        for html_file in HTML_FILES:
            if not html_file.is_file():
                print(f"Missing required file: {html_file.relative_to(ROOT)}", file=sys.stderr)
                failures += 1
                continue

            html = html_file.read_text(encoding="utf-8")
            failures += check_local_resources(html_file, html)
            for number, match in enumerate(SCRIPT_RE.finditer(html), start=1):
                attrs = match.group("attrs")
                if SRC_RE.search(attrs):
                    continue

                type_match = TYPE_RE.search(attrs)
                script_type = type_match.group(1).strip().lower() if type_match else ""
                if script_type not in JS_TYPES:
                    continue

                extension = ".mjs" if script_type == "module" else ".js"
                script_file = temp_dir / f"{html_file.stem}-{number}{extension}"
                script_file.write_text(match.group("source"), encoding="utf-8")
                checked += 1

                result = subprocess.run(
                    ["node", "--check", str(script_file)],
                    capture_output=True,
                    text=True,
                    check=False,
                )
                if result.returncode:
                    failures += 1
                    print(
                        f"JavaScript syntax error in {html_file.relative_to(ROOT)} "
                        f"(inline script {number}):",
                        file=sys.stderr,
                    )
                    print(result.stdout + result.stderr, file=sys.stderr)

    if failures:
        print(f"Failed: {failures} issue(s) across {checked} script(s).", file=sys.stderr)
        return 1

    print(f"Passed: {checked} inline JavaScript block(s) checked.")
    return 0

if __name__ == "__main__":
    raise SystemExit(main())
