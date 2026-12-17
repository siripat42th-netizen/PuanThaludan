#!/usr/bin/env python3
"""Reproducible build script for PuanThaluDan (MAD DASH) v2.5.9 (Boss Post-Finish Placement Fix, รู้มั้ย? Trivia Elimination, MMORPG Redesign, Audition Dance Orbs, APK 16:9 Proportion Fix) — GitHub Pages ready."""
import os
import hashlib

ROOT = os.path.dirname(os.path.abspath(__file__))

MODULE_ORDER = [
    'src/core/constants.js',
    'src/core/diagnostics.js',
    'src/assets/asset-loader.js',
    'src/core/audio.js',
    'src/core/state.js',
    'src/core/bot-dialogue.js',
    'src/core/scoring.js',
    'src/core/game-adapter.js',
    'src/core/host-input.js',
    'src/core/party-director.js',
    'src/core/loop.js',
    'src/network/peer-adapter.js',
    'src/games/stage.js',
    'src/games/dance.js',
    'src/games/aeiou.js',
    'src/games/dash.js',
    'src/games/trivia.js',
    'src/games/relic-rush.js',
    'src/games/fair-judgment.js',
    'src/render/renderer.js',
    'src/ui/host-ui.js',
    'src/ui/guide-modal.js',
    'src/ui/mobile-controller.js',
    'src/core/privacy-gate.js',
    'src/main.js',
]

HEAD_TEMPLATE = """<!DOCTYPE html>
<html lang="th">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover" />
<meta name="robots" content="noindex, nofollow, noarchive, noimageindex" />
<meta name="googlebot" content="noindex, nofollow" />
<meta name="theme-color" content="#080D20" />
<meta name="mobile-web-app-capable" content="yes" />
<meta name="apple-mobile-web-app-capable" content="yes" />
<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
<link rel="icon" type="image/png" href="assets/ui/app_icon_512.png" />
<title>ป่วนทะลุด่าน (MAD DASH) — เกมปาร์ตี้จอใหญ่</title>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link href="https://fonts.googleapis.com/css2?family=Kanit:wght@500;600;700;800&family=Sarabun:wght@400;500;600;700&family=Noto+Sans+Thai:wght@400;500;700&display=swap" rel="stylesheet">
<script src="https://unpkg.com/peerjs@1.5.4/dist/peerjs.min.js" crossorigin="anonymous" referrerpolicy="no-referrer"></script>
<script src="https://cdnjs.cloudflare.com/ajax/libs/qrcodejs/1.0.0/qrcode.min.js" crossorigin="anonymous" referrerpolicy="no-referrer"></script>
<style>
{css}</style>
</head>
<body>
{body}
<script>
{js}
</script>
</body>
</html>
"""

def read_text(rel_path):
    with open(os.path.join(ROOT, rel_path), 'r', encoding='utf-8') as f:
        return f.read()

def build():
    css = read_text('src/styles/main.css')
    body = read_text('src/templates/body.html')
    js_parts = [read_text(m).rstrip() for m in MODULE_ORDER]
    js = "\n\n".join(js_parts)

    out_html = HEAD_TEMPLATE.format(css=css, body=body, js=js)
    out_path = os.path.join(ROOT, 'index.html')
    with open(out_path, 'w', encoding='utf-8', newline='\n') as f:
        f.write(out_html)

    digest = hashlib.sha256(out_html.encode('utf-8')).hexdigest()
    print(f"BUILD OK: {out_path} ({len(out_html.encode('utf-8'))} bytes)")
    print(f"SHA-256 : {digest}")
    return digest

if __name__ == '__main__':
    build()
