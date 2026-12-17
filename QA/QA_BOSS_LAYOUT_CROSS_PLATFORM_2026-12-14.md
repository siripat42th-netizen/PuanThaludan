# QA Report — AEIOU Boss Post-Finish Placement

**Release:** `2.5.7` (`versionCode 35`)  
**Scope:** Host Web/GitHub Pages, Android APK WebView and User Join live canvas.

## Root cause
The previous renderer positioned the boss to the LEFT of the finish line. That was the opposite of the requested layout. The correction now anchors the boss on the far side of the finish marker and explicitly checks the leftmost alpha pixel of the sprite, including the tail.

## Current implementation
- One shared `getAeiouBossLayout()` calculates the post-finish position for Host Web, Android WebView and User Join.
- The layout accounts for the finish marker's half-width, clearance after the line, warning shake, camera shake, rasterization and the right playfield edge.
- The visual envelope includes the sprite at peak lunge, aura, enrage glow/runes, warning ring, ground shadow and name label. The aura/ring radii and name-label font are tuned to fit after the line.
- The sprite's actual alpha pixels (including tail) and the complete non-directional boss envelope must stay to the RIGHT of the marker. The rightmost envelope pixels must remain inside the playfield.
- Directional attack beams remain directed back toward players and are deliberately treated as attacks rather than part of the boss body silhouette. The checker marker is drawn last so it stays visible.
- Gameplay finish threshold remains `x=0.76`; movement, timing, collision, scoring and winner rules are unchanged.

## Production renderer verification
`QA/run_boss_visual_envelope_acceptance.py` loads the actual project sprites/backgrounds/VFX in Chromium, calls production `renderWorldToCanvas()` and `drawGiantMonsterTo()`, draws the production boss routine onto a transparent Canvas2D, separately captures the exact sprite alpha pixels, and scans both alpha bounds against the finish marker and playfield edge.

- Scenarios: **280** (8 bosses × 7 viewport profiles × green/warn/red phases with animation-time samples)
- Passed: **280**
- Failed: **0**
- Minimum sprite/tail clearance from finish marker: **25.44 px**
- Minimum full boss-envelope clearance from finish marker: **11.44 px**
- Minimum right playfield-edge margin: **12.16 px**
- Smallest responsive boss size: **32.18 px** (narrow portrait profile)
- Hero preview: `QA/boss_after_finish_tiger_preview_v2.5.7.png`
- Eight-boss contact sheet: `QA/boss_after_finish_all_8_preview_v2.5.7.png`
- Machine-readable evidence: `QA/boss_after_finish_actual_renderer_summary_v2.5.7.json`

## Cross-platform wiring
- Host Web uses `renderWorldToCanvas()` from `src/render/renderer.js`.
- User Join uses the same function from `src/ui/mobile-controller.js`.
- Android workflow regenerates `index.html` from the same renderer and copies it into WebView assets.

## Limits
This verifies the production renderer and assets with headless Chromium at seven representative viewport profiles. It does **not** claim that GitHub Pages has been deployed, that a newly compiled APK has been installed, or that PeerJS/P2P has been tested across physical devices/networks.
