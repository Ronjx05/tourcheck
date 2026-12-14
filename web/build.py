"""Build web/tourcheck-app.html from the source files in web/src.

Usage:  python web/build.py
The result is one self-contained HTML file that opens with a double click.
GitHub Actions runs this script and fails if the committed app differs from its sources.
"""
import pathlib

WEB = pathlib.Path(__file__).resolve().parent
SRC = WEB / "src"
VENDOR = SRC / "vendor" / "leaflet"


def read(path):
    return path.read_text(encoding="utf-8")


html = f'''<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>TourCheck</title>
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Barlow:wght@400;500;600;700;800&display=swap" rel="stylesheet">
<style>{read(VENDOR / "leaflet.css")}</style>
<style>{read(SRC / "style.css")}</style></head>
<body>
{read(SRC / "body.html")}
<script>{read(VENDOR / "leaflet.js")}</script>
<script>
{read(SRC / "logic.js")}
{read(SRC / "tours.js")}
{read(SRC / "app.js")}
</script>
</body></html>'''

out = WEB / "tourcheck-app.html"
out.write_text(html, encoding="utf-8")
print(f"built {out.relative_to(WEB.parent)} ({len(html):,} characters)")
