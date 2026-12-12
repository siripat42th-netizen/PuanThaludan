@echo off
chcp 65001 >nul
setlocal EnableDelayedExpansion
title สวิตช์ปิด-เปิดเว็บชั่วคราว — ป่วนทะลุด่าน (MAD DASH)
cd /d "%~dp0"

set "REPO_URL=https://github.com/siripat42th-netizen/PuanThaludan.git"
set "PAGES_URL=https://siripat42th-netizen.github.io/PuanThaludan/"
set "CFG_FILE=site-config.json"

if not exist "%CFG_FILE%" (
    echo [ผิดพลาด] ไม่พบไฟล์ %CFG_FILE% ในโฟลเดอร์นี้
    pause
    exit /b 1
)

:MENU
cls
set "CUR_STATE=ไม่ทราบ"
for /f "usebackq delims=" %%s in (`powershell -NoProfile -Command "[Console]::OutputEncoding=[System.Text.Encoding]::UTF8; $c=Get-Content -Raw -Encoding UTF8 '%CFG_FILE%' | ConvertFrom-Json; if($c.siteEnabled){'เปิดใช้งานอยู่ (ON)'}else{'ปิดชั่วคราวอยู่ (OFF)'}"`) do set "CUR_STATE=%%s"

echo ====================================================================
echo   สวิตช์ปิด-เปิดเว็บทั้งเว็บชั่วคราว — ป่วนทะลุด่าน (MAD DASH)
echo   สถานะปัจจุบันในไฟล์: !CUR_STATE!
echo   หน้าเว็บ: %PAGES_URL%
echo ====================================================================
echo.
echo   [1] เปิดเว็บให้เข้าเล่นได้ปกติ (ON)
echo   [2] ปิดเว็บชั่วคราวทันที (OFF)
echo   [3] ปิดเว็บชั่วคราว + พิมพ์ข้อความแจ้งเตือนเอง
echo   [0] ยกเลิก / ปิดหน้าต่าง
echo.
set "CHOICE="
set /p CHOICE="เลือกหมายเลข (0-3) แล้วกด Enter: "
set "CHOICE=!CHOICE: =!"

if "!CHOICE!"=="0" exit /b 0
if "!CHOICE!"=="1" (
    set "NEW_ENABLED=true"
    set "NEW_MSG="
    set "COMMIT_MSG=Switch site status: ON"
    goto :APPLY_CHANGE
)
if "!CHOICE!"=="2" (
    set "NEW_ENABLED=false"
    set "NEW_MSG="
    set "COMMIT_MSG=Switch site status: OFF (maintenance)"
    goto :APPLY_CHANGE
)
if "!CHOICE!"=="3" (
    set "NEW_ENABLED=false"
    echo.
    set "NEW_MSG="
    set /p NEW_MSG="พิมพ์ข้อความที่ต้องการแสดงบนหน้าเว็บตอนปิด (เว้นว่างเพื่อใช้ข้อความเดิม): "
    set "COMMIT_MSG=Switch site status: OFF (custom maintenance message)"
    goto :APPLY_CHANGE
)

echo.
echo กรุณาพิมพ์ตัวเลข 0, 1, 2 หรือ 3 เท่านั้นครับ
timeout /t 2 >nul
goto :MENU

:APPLY_CHANGE
echo.
echo [1/3] กำลังอัปเดตสถานะใน %CFG_FILE% ...
powershell -NoProfile -Command ^
  "$ErrorActionPreference='Stop';" ^
  "$utf8NoBom = New-Object System.Text.UTF8Encoding($false);" ^
  "$raw = [System.IO.File]::ReadAllText('%CD%\%CFG_FILE%', $utf8NoBom);" ^
  "$cfg = $raw | ConvertFrom-Json;" ^
  "$cfg.siteEnabled = ($env:NEW_ENABLED -eq 'true');" ^
  "if ($env:NEW_MSG -and $env:NEW_MSG.Trim().Length -gt 0) { $cfg.maintenanceMessage = $env:NEW_MSG.Trim(); }" ^
  "$json = ($cfg | ConvertTo-Json -Depth 5) + [Environment]::NewLine;" ^
  "[System.IO.File]::WriteAllText('%CD%\%CFG_FILE%', $json, $utf8NoBom);"

if errorlevel 1 (
    echo [ผิดพลาด] อัปเดตไฟล์ %CFG_FILE% ไม่สำเร็จ
    pause
    exit /b 1
)
echo [สำเร็จ] บันทึกสถานะในไฟล์ %CFG_FILE% แล้ว

where git >nul 2>&1
if errorlevel 1 (
    echo [แจ้งเตือน] ไม่พบ Git ในเครื่อง — อัปเดตไฟล์ในเครื่องให้แล้ว กรุณาอัปโหลดไฟล์ %CFG_FILE% ขึ้น GitHub เอง
    pause
    exit /b 0
)

if not exist ".git" (
    echo.
    echo [แจ้งเตือน] โฟลเดอร์นี้ยังไม่เคยเชื่อมกับ GitHub มาก่อน
    set "RUN_FULL="
    set /p RUN_FULL="ต้องการรัน FORCE_UP_GITHUB.bat เพื่ออัปขึ้นเว็บเลยไหม? (Y/N): "
    if /i "!RUN_FULL!"=="Y" (
        call "%~dp0FORCE_UP_GITHUB.bat"
        exit /b %errorlevel%
    )
    echo บันทึกไฟล์เรียบร้อยแล้ว (รัน FORCE_UP_GITHUB.bat ภายหลังเพื่อให้มีผลบนเว็บ)
    pause
    exit /b 0
)

echo [2/3] ตั้งค่าอีเมลปิดบังและบันทึกการเปลี่ยนแปลง...
git config --local user.name "siripat42th-netizen"
git config --local user.email "siripat42th-netizen@users.noreply.github.com"
git add "%CFG_FILE%"
git commit -m "!COMMIT_MSG!" >nul 2>&1
if errorlevel 1 (
    echo [แจ้งเตือน] สถานะบน GitHub ตรงกับที่เลือกอยู่แล้ว ไม่มีการเปลี่ยนแปลงเพิ่มเติม
    pause
    exit /b 0
)

echo [3/3] กำลังส่งคำสั่งปิด-เปิดเว็บขึ้น GitHub...
git push origin main
if not errorlevel 1 goto :DONE_OK

echo [ลองใหม่] กำลังซิงก์ข้อมูลล่าสุดจาก GitHub แล้วส่งซ้ำ...
git pull --rebase origin main >nul 2>&1
git push origin main
if errorlevel 1 (
    echo [ไม่สำเร็จ] ส่งขึ้น GitHub ไม่ผ่าน กรุณาตรวจอินเทอร์เน็ตหรือการล็อกอิน GitHub แล้วลองใหม่
    pause
    exit /b 1
)

:DONE_OK
echo.
echo ====================================================================
if "!NEW_ENABLED!"=="true" (
    echo   สั่ง "เปิดเว็บ" เรียบร้อยแล้ว!
) else (
    echo   สั่ง "ปิดเว็บชั่วคราว" เรียบร้อยแล้ว!
)
echo   รอประมาณ 1-2 นาทีเพื่อให้หน้าเว็บอัปเดต: %PAGES_URL%
echo ====================================================================
echo.
pause
