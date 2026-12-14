# คู่มือเผยแพร่ ป่วนทะลุด่าน — GitHub Pages และ Android APK

- Repository: `https://github.com/siripat42th-netizen/PuanThaludan.git`
- GitHub Pages: `https://siripat42th-netizen.github.io/PuanThaludan/`
- APK Releases: `https://github.com/siripat42th-netizen/PuanThaludan/releases/latest`

## อัปโหลดจาก Windows

1. ติดตั้ง Git และ Python 3
2. เปิดโฟลเดอร์โปรเจกต์และดับเบิลคลิก `FORCE_UP_GITHUB.bat`
3. สคริปต์จะสร้าง build และ push แบบรักษาประวัติเดิม ไม่ใช้ force push
4. เปิดแท็บ GitHub Actions และตรวจ workflow Verify ให้ผ่านก่อน Deploy Pages หรือ Build APK

## ตั้งค่า GitHub ครั้งแรก

- Settings → Pages → Build and deployment: GitHub Actions
- Settings → Actions → General: เปิด Read and write permissions ตามที่ workflow ต้องใช้
- ตั้งค่า Keystore Secrets เฉพาะกรณีต้องการ Release-signed APK; หากไม่มีจะใช้ Debug APK สำหรับทดสอบ

## Build ด้วยตนเอง

```bash
python3 build.py
```

ตรวจด้วย GitHub Actions ก่อนเผยแพร่ทุกครั้ง โดย workflow จะตรวจ JavaScript, build และรันชุด regression tests
