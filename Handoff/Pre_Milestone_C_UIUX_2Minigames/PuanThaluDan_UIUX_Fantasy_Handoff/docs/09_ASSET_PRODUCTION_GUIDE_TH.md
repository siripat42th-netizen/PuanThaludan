# 09 — Asset Production Guide

## Existing References

`reference_art/` contains seven original environment backgrounds copied from v0.6.0:
- stage_dance_arena.jpg
- aeiou_courtyard.jpg
- dash_stage_1_bridge.jpg
- dash_stage_2_storm.jpg
- dash_stage_3_ice.jpg
- dash_stage_4_volcano.jpg
- victory_arena.jpg

Use these as visual references and existing scene assets; redesign UI framing, overlays, ornaments, and transition effects to harmonize with them.

## UI Art Assets to Produce

### Brand / Environment UI

- Main logo lockup: Thai title + MAD DASH descriptor
- Portal/title background layers: far background, islands, gate, particles (separate where possible)
- Lobby hall dressing: banners, crystal lanterns, map board, portal frame
- Game mode crests: Dance, Aeiou, Dash, Free Stage
- Decorative frame kit: corner ornaments, separators, tabs, panels, button trims
- Podium kit: 1st/2nd/3rd plinth, crown/light beam, confetti sprites

### HUD Assets

- universal status icons: network, time, player count, ready, spectator, pause
- game-specific indicators: arrow sequence, traffic light, stage hazard warnings
- game stage title plates
- mobile controller button skins (normal/pressed/disabled/active)

### Feedback / Effects

- button click spark (small)
- ready seal
- countdown ring
- score reward burst
- finish line burst
- reconnect pulse
- champion confetti

## Delivery Formats

- SVG for icons, line ornaments, scalable frames
- PNG/WebP transparent for raster UI art and effects
- JPG/WebP for full-bleed scenes
- JSON manifest for asset keys, dimensions, file size, theme, and fallback
- Avoid baking live text, dynamic scores, room codes, or labels into images

## Naming Convention

`ui_<surface>_<component>_<state>_<variant>.<ext>`

Examples:
- `ui_host_button_primary_idle.svg`
- `ui_mobile_control_hold_pressed.svg`
- `ui_shared_status_reconnecting.svg`
- `ui_results_podium_first.png`

## Production Notes

- All important elements need idle/hover/pressed/disabled/focus states where relevant
- Text must be HTML/CSS, not baked into art, except logo wordmark
- Keep 1x/2x export rules consistent; SVG preferred for icons
- Use sprite atlases only for repeated effects, with metadata
- Keep fallback assets for missing files; do not leave broken-image icons
- Optimize after measuring; never reduce original art quality solely to make a benchmark pass

## Not Included

- Character Redesign 50 Pack is not included or changed by this deliverable
- Do not build character art around the old 18-avatar hardcoded count; use MascotRegistry metadata
