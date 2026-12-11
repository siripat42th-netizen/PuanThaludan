# 04 — QA Acceptance Matrix

## A. Viewport coverage

| Screen | Viewport | Required checks |
|---|---|---|
| Host desktop | 1440×900 | Header hierarchy, 6 modes, stage, dock, roster, utility menu |
| Host desktop | 1366×768 | No overlap; stage remains dominant; selected-mode controls visible |
| Host compact | 1280×720 | No truncated primary CTA; no accidental wrapping |
| Host tablet | 1024×768 | Roster as drawer; tools not crowding stage |
| Host tablet | 960×600 | Compact layout, no clipped controls |
| Host phone | 390×844 with `?host=1` | Compact Host UI; controls in panel; no content hidden |
| Host landscape | 844×390 with `?host=1` | Stage + controls balanced; no vertical clipping |
| Launcher | 360×800 | Join form, Host CTA, guide, safe-area, keyboard |
| Launcher | 390×844 | Same; balanced margins and hierarchy |
| Launcher | 430×932 | No stretched controls or excessive empty space |
| Player portrait | 390×844 | Join flow, character search, active controls, scroll |
| Player portrait | 360×800 | Small-screen no-overflow check |
| Player landscape | 844×390 | Live stage left / controls right; all action buttons visible |
| Tablet APK | width >680px | APK must route to launcher before app bootstrap |
| iOS Safari / Android Chrome | HTTPS URL | QR join, orientation, browser safe areas, reconnect |

## B. Functional coverage

- [ ] Join by QR link with room query
- [ ] Join by manually entered room code
- [ ] Host launcher button opens Host once; no duplicate init
- [ ] Host can create room and see real room state
- [ ] QR fallback displays code and URL when QR library unavailable
- [ ] APK local origin warning remains accurate
- [ ] APK configured with GitHub Pages base URL generates a valid public join URL
- [ ] All 6 modes remain selectable and playable
- [ ] All 110 characters remain searchable/selectable
- [ ] Host roster open/close and count correct
- [ ] Bot setup affects bot count/difficulty exactly as before
- [ ] Party pause/resume/skip/restart/end flows remain intact
- [ ] Player guide/music/haptic/leave controls remain available
- [ ] Connection banner, reconnect, late join and room_closed remain accurate
- [ ] Fair Judgment clue remains private and vote/score behavior unchanged
- [ ] Relic Rush controls/carry/dash behavior unchanged
- [ ] Dash controls and 4 stages unchanged

## C. Visual quality checklist

- [ ] One clear primary action per step/group
- [ ] Secondary and utility actions do not compete visually
- [ ] No excessive glow, multiple borders, or stacked shadows on routine buttons
- [ ] No nested card-on-card except where needed for a modal or distinct panel
- [ ] Consistent spacing/radius/type hierarchy across screens
- [ ] Thai copy does not wrap awkwardly or clip
- [ ] Timer, room code and score use tabular numerals
- [ ] No text over busy artwork without a contrast scrim
- [ ] No unintended horizontal page overflow
- [ ] No clipped content behind safe areas or keyboard
- [ ] Mobile touch target at least 48×48px or equivalent hit area
- [ ] Reduced motion honored
- [ ] Keyboard focus visible and tab order usable
- [ ] Pinch zoom not blocked unnecessarily

## D. Baseline regression

- [ ] All 12 existing `tests/run_*.py` suites pass (baseline **106 checks**)
- [ ] `python3 build.py` succeeds
- [ ] Build is deterministic; record SHA-256
- [ ] `node --check` succeeds for built inline JavaScript
- [ ] `Source/index.html` hash unchanged
- [ ] No new Game Engine / framework / CDN / dependency
- [ ] New test covers APK bootstrap before `main.js` routing
- [ ] New test covers Force UP non-destructive behavior and failed-build stop

## E. Delivery evidence

- [ ] Screenshot for each viewport group, with browser/device + dimensions
- [ ] At least one screenshot in each of the 6 gameplay modes on mobile controls
- [ ] APK build log from GitHub Actions or local Gradle
- [ ] APK install test on at least one physical Android device
- [ ] Cross-device test: Android + iOS or two supported browsers
- [ ] Clear status: PASS / FAIL / BLOCKED / NOT VERIFIED
- [ ] File diff, changelog, known issues and test output included

**Release rule:** A source-level PASS without screenshot/device evidence must remain `NOT VERIFIED` for visual/runtime/device acceptance.
