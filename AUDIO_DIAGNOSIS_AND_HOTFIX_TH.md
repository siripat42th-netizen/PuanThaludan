# ตรวจสอบและแก้ระบบเสียง — PuanThaluDan v2.2.8 Audio Recovery Hotfix

วันที่ตรวจ: 12 ธันวาคม 2026

## สิ่งที่ยืนยันได้จากแพ็กเกจต้นฉบับ
- มี BGM WAV 15 ไฟล์ครบและอ่านเป็น PCM 16-bit mono 22,050 Hz ได้
- ชื่อไฟล์ใน `BGM_AUDIO_FILES` ตรงกับไฟล์ใน `assets/audio/`
- Workflow ของ GitHub Pages และ Android APK สร้าง `index.html` และคัดลอก `assets/` เข้า output
- ฝั่ง Host และ User มีการเรียก MusicEngine / Sound จริง แต่ชุดทดสอบเดิมเป็น static checks และตรวจ WAV ไม่ได้พิสูจน์เสียงจากลำโพงบนอุปกรณ์จริง

## ช่องโหว่ที่พบ
ใน `src/core/audio.js` หาก Web Audio context หรือ music gain ใช้งานไม่ได้ หรือ `AudioContext.resume()` ปฏิเสธการเริ่มเสียง ฝั่ง APK มีบางเส้นทางที่ข้าม HTMLMediaElement fallback แล้วเลือก Synth fallback ทันที ทั้งที่ Synth fallback ยังต้องพึ่ง AudioContext ตัวเดิมที่มีปัญหา จึงอาจลงท้ายด้วยความเงียบทั้งที่ไฟล์ BGM อยู่ครบ

## การแก้ไขในแพ็กเกจนี้
1. ให้เส้นทางที่ไม่มี AudioContext / music gain ทดลองเล่น BGM ด้วย HTMLMediaElement ก่อน
2. เมื่อ `AudioContext.resume()` ล้มเหลว ให้ลอง HTMLMediaElement fallback ทั้ง APK และเว็บ ไม่ยกเว้น APK
3. เมื่อสร้าง BufferSource หรือเริ่มเล่น BufferSource ไม่สำเร็จ ให้ลอง HTMLMediaElement ก่อน Synth fallback
4. เพิ่ม `window.PTD_AUDIO_DIAGNOSTICS()` สำหรับตรวจสถานะบนอุปกรณ์จริง โดยไม่เพิ่มปุ่มหรือเปลี่ยน UI/UX
5. เพิ่มชุดทดสอบ `tests/run_v229_audio_recovery_suite.py`

## วิธีตรวจบนเครื่องจริง
หลังติดตั้ง/Deploy แพ็กเกจนี้ ให้เริ่ม Host แล้วกดปุ่มลำโพงหนึ่งครั้ง จากนั้นให้ผู้เล่น Join และกดปุ่มลำโพงบนมือถือหนึ่งครั้ง หากยังไม่มีเสียง ให้เปิด Console ของหน้าเว็บ/ WebView แล้วเรียก `PTD_AUDIO_DIAGNOSTICS()` และเก็บผลลัพธ์ไว้ตรวจต่อ โดยดู `audioContextState`, `musicVolume`, `sfxVolume`, `track`, `usingRealAudio`, `pendingGestureRetry`, และ `htmlAudio.errorCode`

## ข้อจำกัดการยืนยัน
แพ็กเกจต้นฉบับไม่มี APK ที่คอมไพล์แล้ว และสภาพแวดล้อมนี้ไม่สามารถทดสอบลำโพงบนโทรศัพท์จริงหรือเชื่อม WebView จริงได้ จึงยืนยันได้ว่าแก้ช่องโหว่ใน fallback และชุดทดสอบผ่าน แต่ยังไม่อ้างว่าได้พิสูจน์เสียงออกจาก APK/GitHub Pages บนอุปกรณ์จริงแล้ว
