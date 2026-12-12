# 07 — Architecture, Networking & Resilience

## Guiding decision
รักษา HTML game as baseline and refactor incrementally. Do not perform a full rewrite or switch engine without a month-1 technical spike proving that the current Canvas approach cannot meet the target. The release can be static web-hosted if connectivity constraints are documented.

## Suggested boundaries
- `PartyDirector`: playlist and state machine
- `RoomService`: room lifecycle, join, leave, ready, player roster
- `NetworkAdapter`: PeerJS/WebRTC or selected transport; handles connect/disconnect/retry
- `HostInputAdapter`: keyboard/gamepad mapping
- `MobileInputAdapter`: touch controller and pointer lifecycle
- `GameAdapter`: shared interface (`setup`, `start`, `update`, `handleInput`, `finish`, `reset`, `getScore`)
- `ScoringService`: per-round score and overall totals
- `MascotRegistry` + `AssetLoader`
- `Renderer`: Canvas drawing, sprite animation, UI overlay
- `Diagnostics`: structured errors, session events, performance counters

## Network requirements
- Unique room identifier + player identity; validate all incoming messages and clamp values
- Room owner is authoritative for score and game state; client sends input intent only
- Rate-limit input messages and ignore stale/out-of-round messages
- duplicate join and reconnect should map to same participant identity where session token permits
- stale connections cleaned up; explicit leave/disconnect state
- handle PeerJS broker/signaling unavailable and WebRTC peer connectivity failure
- fallback mode must be explicit; do not imply BroadcastChannel lets a remote phone reach host across devices
- network state labels: connecting, connected, reconnecting, disconnected, failed
- use sequence/timestamp/roundId to prevent old inputs applying to new rounds

## Third-party dependencies
Current file depends on PeerJS, QRCode.js and Google Fonts. Month 1 must record license/version/SRI or local packaging decision, CDN outages, CSP and HTTPS requirements. QR code must have manual room-code fallback. Fonts must fallback cleanly. PeerJS server/service availability must be documented; if external broker remains, not an offline product

## Performance budget (initial target; verify on target devices)
- Desktop host: stable 60 FPS target; acceptable floor 30 FPS during heavy effects
- Mobile controller: input feedback immediate; input send rate capped/debounced; avoid excessive DOM reflow
- Game state: use one authoritative requestAnimationFrame loop; no duplicate loops/timers after restart
- Visual effects bounded/pool particles; no unbounded arrays
- loading: show progress/failed asset state; avoid blocking all UI forever

## Security/basic abuse prevention
- validate message schema, payload sizes, player count, action rate, allowed mode/phase
- scores and ranks calculated on host authoritative game state, never accept client-supplied score
- sanitize player display names and render as text, not HTML
- don't collect personal data beyond temporary nickname/player id needed for match
