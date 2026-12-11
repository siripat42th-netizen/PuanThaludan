# 11 — QA & Acceptance Checklist

## Host

- [ ] Title โหลดพร้อม progress และ failure state ที่แก้ไขได้
- [ ] สร้าง/เปิดห้องแล้ว Room Code/QR ตรงกับ join URL จริง
- [ ] Copy Room Code / Invite Link มี feedback
- [ ] Empty Lobby แสดงคำชวนเพื่อนและไม่ดูเหมือน error
- [ ] player count ตรงกับ roster หลัง join/leave/reconnect
- [ ] Host participate on/off สร้างหรือถอด host player โดยไม่ duplicate
- [ ] Playlist enable/reorder/save ทำงานจริง
- [ ] Start Party ต้องไม่เริ่มซ้ำเมื่อ double-click
- [ ] Ready Check / countdown cancel / Start Now ทำงานถูกต้อง
- [ ] Pause หยุด game timer และ PartyDirector transition timer
- [ ] Skip/Restart/End มี confirm และทำตามผลที่อธิบาย
- [ ] Round result แสดง raw/normalized/party total ไม่สลับกัน
- [ ] Auto playlist ไปเกมถัดไปเองตาม timer/config
- [ ] Final result/podium/tie-break order ถูกต้อง

## Mobile Join

- [ ] QR deep link เปิดห้องที่ถูกต้อง
- [ ] Manual Room Code fallback ใช้งานได้
- [ ] Invalid/expired room แสดงทางออก
- [ ] Nickname validation และ character selection
- [ ] Join button แสดง pending/acknowledgement
- [ ] Ready toggle sync กับ Host
- [ ] Late join แสดง spectator state และไม่เปิดปุ่มควบคุมที่ไม่มีผล
- [ ] Mobile Live View ไม่ทำให้ controller ถูกบีบจนแตะยาก
- [ ] Landscape/portrait/orientation change ไม่ค้าง input
- [ ] Pointer up/cancel/blur ปล่อย hold state
- [ ] Reconnect ไม่สร้าง duplicate player card

## Gameplay UI

- [ ] Dance sequence, progress, time and input feedback ตรงกับ game state
- [ ] Aeiou green/yellow/red มีคำและสัญลักษณ์ร่วมกับสี
- [ ] Aeiou ปล่อย input เมื่อ finger cancelled/lost focus
- [ ] Dash stage number/title/obstacle cue ตรงกับ Stage 1–4
- [ ] Free Stage joystick/jump/cheer ถูกต้อง
- [ ] controls ไม่ยิงซ้ำเกิน limit

## Visual / Accessibility

- [ ] อ่านได้ที่ 1920×1080 และ 1366×768
- [ ] Mobile 360×740 / 390×844 / 430×932
- [ ] Safe area / bottom gesture area ไม่ทับปุ่ม
- [ ] Contrast AA สำหรับข้อความปกติ
- [ ] Focus outline visible
- [ ] Touch targets ≥48 px
- [ ] Reduced Motion ลด effect โดยไม่หาย cue สำคัญ
- [ ] Volume controls แยก Music/SFX
- [ ] no horizontal overflow / broken image / clipped Thai text

## Real Network / Reliability

- [ ] Host refresh behavior documented and tested
- [ ] Mobile refresh/reconnect retains expected identity
- [ ] Peer/signaling unavailable state truthful and recoverable
- [ ] host lost / room closed state correct
- [ ] session token not exposed in UI/log/QR unnecessarily
- [ ] scores remain authoritative on Host and are not double-awarded
- [ ] repeated transitions do not create duplicate timers/RAF loops

## Evidence Required

Each test result must include:
- build identifier/commit
- browser/device + viewport
- steps and expected/actual
- screenshot/video where useful
- pass/fail/blocked with reason

No result may be marked Pass based only on visual inspection if network or input behavior is involved.
