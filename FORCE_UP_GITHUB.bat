@echo off
chcp 65001 >nul
setlocal EnableDelayedExpansion
title Upload GitHub — ป่วนทะลุด่าน v1.2.10 (GitHub Pages + Android APK)
cd /d "%~dp0"

set "REPO_URL=https://github.com/siripat42th-netizen/PuanThaludan.git"
set "PAGES_URL=https://siripat42th-netizen.github.io/PuanThaludan/"
set "RELEASE_URL=https://github.com/siripat42th-netizen/PuanThaludan/releases/latest"
set "ACTIONS_URL=https://github.com/siripat42th-netizen/PuanThaludan/actions"

echo ====================================================================
echo   ป่วนทะลุด่าน (MAD DASH) v1.2.10 — อัปขึ้น GitHub อัตโนมัติ
echo   ปลายทาง: %REPO_URL%
echo ====================================================================
echo.

where git >nul 2>&1
if errorlevel 1 (
    echo [ผิดพลาด] ไม่พบโปรแกรม Git ในเครื่อง กรุณาติดตั้งจาก https://git-scm.com ก่อนครับ
    pause
    exit /b 1
)

if exist "Assets" (
    ren "Assets" "assets_tmp_casefix" >nul 2>&1
    ren "assets_tmp_casefix" "assets" >nul 2>&1
)
if not exist "assets\mascots\char_001.png" (
    echo [ผิดพลาด] ไม่พบโฟลเดอร์ assets กรุณาแตกไฟล์ ZIP ให้ครบก่อนรันครับ
    pause
    exit /b 1
)

where python >nul 2>&1
if errorlevel 1 goto :SKIP_BUILD
echo [1/5] กำลังประกอบไฟล์หน้าเว็บ index.html ล่าสุด...
python build.py
if errorlevel 1 (
    echo [หยุดทำงาน] build.py ไม่สำเร็จ — ยกเลิกการอัปขึ้น GitHub
    pause
    exit /b 1
)
goto :AFTER_BUILD

:SKIP_BUILD
echo [1/5] ใช้ไฟล์ index.html ที่ประกอบพร้อมใช้งานไว้แล้ว

:AFTER_BUILD
echo [2/5] เตรียมคลังและบังคับชื่อโฟลเดอร์ assets เป็นตัวพิมพ์เล็ก...
if not exist ".git" git init
git config core.ignorecase false
git branch -M main
git remote remove origin >nul 2>&1
git remote add origin "%REPO_URL%"

REM บังคับใช้นามแฝงและอีเมล noreply เฉพาะคลังนี้ทุกครั้ง เพื่อไม่ให้อีเมลส่วนตัวหลุดในประวัติ Commit
git config --local user.name "siripat42th-netizen"
git config --local user.email "siripat42th-netizen@users.noreply.github.com"

echo [3/5] จัดเก็บไฟล์ทั้งหมดและสร้างจุดบันทึก...
git rm -r --cached Assets >nul 2>&1
git add -A
git commit -m "Release v1.2.10: Fix Android APK build & GitHub Pages" >nul 2>&1
if errorlevel 1 (
    git commit --allow-empty -m "Release v1.2.10: Trigger Pages & APK" >nul 2>&1
)

echo [4/5] กำลังส่งไฟล์ขึ้น GitHub...
git fetch origin main >nul 2>&1
git push -u origin main
if not errorlevel 1 goto :PUSH_OK

echo.
echo [แจ้งเตือน] พบไฟล์เดิมบน GitHub ที่ประวัติต่างจากโฟลเดอร์นี้
set "CONFIRM_FORCE="
set /p CONFIRM_FORCE="ต้องการอัปทับข้อมูลเดิมบน GitHub เลยไหม? (พิมพ์ Y แล้วกด Enter): "
set "CONFIRM_FORCE=!CONFIRM_FORCE: =!"
if /i "!CONFIRM_FORCE!"=="Y" goto :DO_FORCE
if /i "!CONFIRM_FORCE!"=="YES" goto :DO_FORCE

echo [ยกเลิก] ไม่ได้เขียนทับข้อมูลเดิม
pause
exit /b 1

:DO_FORCE
echo [5/5] กำลังอัปทับข้อมูลเดิมขึ้น GitHub...
git push --force origin main
if errorlevel 1 (
    echo [ไม่สำเร็จ] อัปขึ้น GitHub ไม่ผ่าน กรุณาตรวจการล็อกอิน GitHub
    pause
    exit /b 1
)

:PUSH_OK
echo.
echo ====================================================================
echo   อัปขึ้น GitHub สำเร็จแล้ว! ระบบจะรัน 2 งานอัตโนมัติ:
echo   1) Deploy GitHub Pages -^> %PAGES_URL%
echo   2) Build Android APK   -^> %RELEASE_URL%
echo   ติดตามผลสีเขียวได้ที่   -^> %ACTIONS_URL%
echo ====================================================================
echo.
pause
