# 07 — Motion, Sound & Haptic Feedback

## Motion Language

- **Portal reveal:** Title เข้าเกมด้วย portal bloom + logo reveal 500–900 ms
- **Panel transition:** slide/fade 180–260 ms; ไม่ทำ zoom ซ้อนหลายชั้น
- **Card join:** player card pop-in 180 ms และ spark เล็ก ๆ หนึ่งครั้ง
- **Ready:** seal stamp / ring fill 160–220 ms; ไม่สั่นทั้งหน้าจอ
- **Countdown:** 3/2/1 ใช้ scale-in + light pulse ช่วงละ 500–700 ms
- **Round result:** rank reveal เป็นลำดับ; ปุ่ม Skip Animation มีตลอด
- **Champion:** podium light, confetti 2–3 วินาทีแล้วหยุด ไม่วนไม่รู้จบ
- **Hazard tell:** แสดง cue ล่วงหน้าอย่างพอเพียงก่อนเกิดอุปสรรค

## Feedback Rules

- ทุก action ต้องมี pressed/active state ชัด
- Ready/Join/Copy ต้องมี success acknowledgement
- Network action ต้องแสดง pending ก่อนแล้วค่อย confirmed
- Error ต้องคงข้อความไว้จนผู้ใช้รับทราบ ไม่หายเร็วเหมือน toast ทั่วไป
- Destructive action ใช้ confirmation modal และอธิบายผล

## Sound Layers

1. **Music:** lobby ambience, stage theme, gameplay loop, results/celebration
2. **UI SFX:** hover (desktop only), focus, confirm, back, join, ready, countdown
3. **Gameplay SFX:** hit/miss, jump, footsteps, warning, finish, collision
4. **Network SFX:** reconnect sound optional, muted by default if disruptive
5. **Voice/announcer:** future optional, not a release blocker

## Audio Controls

- Master, Music, SFX sliders แยกกัน
- Mute Music / Mute SFX
- Preview sound in Settings
- First interaction handles browser audio unlock; explain when sound cannot start automatically
- Mobile default should avoid surprise loud audio; remember local preference only where permitted

## Haptic (Mobile)

- Short tick: button acceptance
- Medium pulse: countdown / checkpoint
- Strong double pulse: hazard / result event
- Respect vibration availability and user setting; never make vibration required to play

## Reduced Motion

- Disable parallax, continuous particles, screen shake, heavy zooms
- Keep essential status transitions and gameplay telegraphs
- Do not remove warning cues when disabling motion
