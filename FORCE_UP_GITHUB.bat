@echo off
setlocal EnableExtensions
title Upload GitHub - MAD DASH v2.2.0

rem Keep this batch file ASCII-only and CRLF to avoid Windows CMD encoding issues.
set "SOURCE_DIR=%~dp0"
set "REPO_URL=https://github.com/siripat42th-netizen/PuanThaludan.git"
set "PAGES_URL=https://siripat42th-netizen.github.io/PuanThaludan/"
set "RELEASE_URL=https://github.com/siripat42th-netizen/PuanThaludan/releases/latest"
set "ACTIONS_URL=https://github.com/siripat42th-netizen/PuanThaludan/actions"
set "WORK_DIR=%TEMP%\PuanThaluDan_GitHub_Publish_%RANDOM%_%RANDOM%"
set "PYTHON_CMD="

cd /d "%SOURCE_DIR%" || goto :FAIL_SOURCE

echo ========================================================================
echo MAD DASH v2.2.0 - SAFE GITHUB UPLOAD
echo Repository: %REPO_URL%
echo ========================================================================
echo.

where git >nul 2>&1
if errorlevel 1 (
    echo ERROR: Git for Windows was not found. Install Git and try again.
    goto :FAIL
)

rem Prefer the Python Launcher, then fall back to python.exe.
where py >nul 2>&1
if not errorlevel 1 (
    py -3 --version >nul 2>&1
    if not errorlevel 1 set "PYTHON_CMD=py -3"
)
if not defined PYTHON_CMD (
    where python >nul 2>&1
    if not errorlevel 1 (
        python --version >nul 2>&1
        if not errorlevel 1 set "PYTHON_CMD=python"
    )
)
if not defined PYTHON_CMD (
    echo ERROR: Python 3 was not found. Install Python 3 and enable the PATH option.
    goto :FAIL
)

rem Windows Explorer merges ZIP entries named Assets and assets into one folder.
rem This package contains one canonical lowercase assets folder only.
if not exist "assets\mascots\char_001.png" (
    echo ERROR: Required file assets\mascots\char_001.png is missing.
    echo Extract the complete ZIP into a new folder before running this script.
    goto :FAIL
)

if not exist "build.py" (
    echo ERROR: build.py is missing. Run this script from the extracted project folder.
    goto :FAIL
)

echo [1/5] Building the web project...
rem Build command: python build.py (or py -3 build.py when the Python Launcher is installed).
%PYTHON_CMD% build.py
if errorlevel 1 (
    echo ERROR: build.py failed. No files were uploaded.
    goto :FAIL
)

 echo [2/5] Cloning the existing GitHub repository...
git clone "%REPO_URL%" "%WORK_DIR%"
if errorlevel 1 (
    echo ERROR: Could not clone the repository. Check network access and GitHub sign-in.
    goto :FAIL
)

cd /d "%WORK_DIR%" || goto :FAIL

rem Start from origin/main when it exists; support empty repositories too.
git show-ref --verify --quiet refs/remotes/origin/main
if not errorlevel 1 (
    git checkout -B main origin/main
) else (
    git rev-parse --verify HEAD >nul 2>&1
    if errorlevel 1 (
        git checkout --orphan main
    ) else (
        git checkout -B main
    )
)
if errorlevel 1 (
    echo ERROR: Could not prepare the main branch.
    goto :FAIL
)

rem Remove obsolete workflow YAML files not included in this package.
if exist ".github\workflows" (
    for %%F in (.github\workflows\*.yml .github\workflows\*.yaml) do (
        if exist "%%~fF" if not exist "%SOURCE_DIR%.github\workflows\%%~nxF" (
            echo Removing obsolete workflow %%~nxF
            del /q "%%~fF"
        )
    )
)

echo [3/5] Copying project files into the cloned repository...
rem Add dot after the source path so the quoted argument does not end in a backslash.
rem A trailing backslash can swallow the closing quote in Robocopy argument parsing.
echo Copy source: "%SOURCE_DIR%."
echo Copy destination: "%WORK_DIR%"
robocopy "%SOURCE_DIR%." "%WORK_DIR%" /E /COPY:DAT /R:2 /W:2 /XD ".git" "node_modules" ".gradle" /XF "Thumbs.db" "desktop.ini"
if errorlevel 8 (
    echo ERROR: Robocopy could not copy all project files.
    goto :FAIL
)

cd /d "%WORK_DIR%" || goto :FAIL
%PYTHON_CMD% build.py
if errorlevel 1 (
    echo ERROR: Build failed inside the cloned repository.
    goto :FAIL
)
if not exist "assets\mascots\char_001.png" (
    echo ERROR: The assets folder is missing after file copy.
    goto :FAIL
)

git config --local user.name "siripat42th-netizen"
git config --local user.email "siripat42th-netizen@users.noreply.github.com"

echo [4/5] Creating a commit...
git add -A
if errorlevel 1 goto :FAIL
git diff --cached --quiet
if errorlevel 2 goto :FAIL
if errorlevel 1 (
    git commit -m "Fix v2.2.0 build verification and Windows upload"
) else (
    git commit --allow-empty -m "Trigger v2.2.0 Pages and Android APK rebuild"
)
if errorlevel 1 goto :FAIL

echo [5/5] Pushing to GitHub without force push...
git push -u origin main
if errorlevel 1 (
    echo ERROR: GitHub rejected the push.
    echo Check the Git error above, repository permissions, and branch protection.
    echo This script will NOT force-push or overwrite remote history.
    goto :FAIL
)

echo.
echo ========================================================================
echo PUSH COMPLETED SUCCESSFULLY
echo GitHub Pages: %PAGES_URL%
echo Latest APK:   %RELEASE_URL%
echo Actions:      %ACTIONS_URL%
echo Check GitHub Actions for green deployment and APK build results.
echo ========================================================================
cd /d "%SOURCE_DIR%"
rd /s /q "%WORK_DIR%" >nul 2>&1
pause
exit /b 0

:FAIL_SOURCE
echo ERROR: Could not open the extracted source folder.
:FAIL
echo.
echo Upload was NOT confirmed. Read the error above before trying again.
if defined WORK_DIR if exist "%WORK_DIR%" echo Working copy kept for diagnosis: %WORK_DIR%
echo.
pause
exit /b 1
