# 08 — States, Accessibility & Responsive Behavior

## State Matrix ที่ต้องออกแบบ

### Room / Network

- No room / invalid code
- Resolving invite URL
- Connecting
- Connected
- Reconnecting with attempt count
- Disconnected
- Host unavailable
- Room closed/expired
- Peer/signaling service unavailable
- Join accepted / join rejected
- Duplicate session/rejoin in progress

### Party / Gameplay

- Empty lobby
- One player / minimum not met
- Ready / not ready
- Ready timer expired
- Countdown cancelled
- Intro / playing / paused / recovering
- Player late-join spectator
- Player disconnected mid-round
- Round finalizing
- Intermission
- Final results / rematch pending

### Assets / Performance

- Loading assets with progress
- Asset failed with retry/skip only if safe
- Low FPS warning (host diagnostics only)
- Unsupported browser / missing WebRTC / insecure context
- Audio blocked until gesture

## Error Copy Principles

- พูดภาษาผู้เล่น ไม่ใช้ raw error code เป็นข้อความหลัก
- บอกสิ่งที่เกิดขึ้น + ผลกระทบ + ขั้นตอนถัดไป
- แยก “กำลังลองเชื่อมใหม่” กับ “เชื่อมต่อไม่ได้”
- ห้ามอ้างว่า reconnect สำเร็จจน Host ack/session ยืนยัน

## Accessibility

- Contrast: text/background เป้าหมาย WCAG AA สำหรับ body text; ตรวจสีจริงบนฉากหลากหลาย
- Never communicate state using color alone
- Keyboard navigation and visible focus on Host
- Touch targets 48×48 CSS px minimum; primary control larger
- Reduced Motion toggle
- Volume controls independent
- Captions/text cue for critical audio event
- Text resize 100–200% without critical controls disappearing
- Screen reader labels for buttons/inputs/status; avoid announcing rapidly changing timer every frame
- Avoid flash/strobe and repeated high frequency shake

## Responsive Checks

- Host 1920×1080 and 1366×768
- Host small window / browser zoom 125–150%
- Mobile 360×740, 390×844, 430×932 (representative)
- Landscape short height
- Safe area notch and bottom gesture area
- Touch with one finger; test pointercancel, orientation change, background/foreground

## Safety of Interaction

- End Party/Restart/Skip require confirmation
- Leave Room separate from gameplay action zone
- prevent double-click/double-submit
- loading buttons show pending state and are disabled until result
- modal traps focus on Host; Escape/back behavior explicit
