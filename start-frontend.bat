@echo off
REM CricketService - Start UI Script (Windows)
REM This script starts the frontend

REM Parse parameters: --silent and --v1|--v2 (V2 is the default)
set SILENT_MODE=false
set UI_VERSION=v2
for %%A in (%*) do (
    if /i "%%A"=="--silent" set SILENT_MODE=true
    if /i "%%A"=="--v1" set UI_VERSION=v1
    if /i "%%A"=="--v2" set UI_VERSION=v2
)

REM Pick the frontend project, start command and landing page for the selected UI version
set UI_DIR=CricketService.UI.V2
set UI_CMD=npm run dev
set UI_PATH=
if /i "%UI_VERSION%"=="v1" (
    set UI_DIR=CricketService.UI
    set UI_CMD=npm run start-both
    set UI_PATH=/records
)

REM Start frontend in new window
if "%SILENT_MODE%"=="false" (
    echo 🎨 Starting Frontend, UI %UI_VERSION%...
    start "CricketService Frontend" cmd /k "cd %UI_DIR% && %UI_CMD%"
) else (
    start "" /min cmd /c "cd %UI_DIR% && %UI_CMD% >nul 2>&1"
)

REM Wait until the dev server really answers (it has to compile first) before opening Chrome
if "%SILENT_MODE%"=="false" echo ⏳ Waiting for the frontend to be healthy...
call "%~dp0scripts\wait-for-url.bat" http://localhost:44440 180
if errorlevel 1 (
    set UI_OK=false
    if "%SILENT_MODE%"=="false" echo ❌ the frontend did not become healthy in time - not opening it. Check its window / logs.
) else (
    set UI_OK=true
)

if "%UI_OK%"=="true" (
    if "%SILENT_MODE%"=="false" echo 🌐 Opening frontend in new tab...
    start "" "chrome.exe" --incognito --new-window "http://localhost:44440%UI_PATH%" --user-data-dir="%TEMP%\CricketService-Chrome"
)

if "%SILENT_MODE%"=="false" (
    echo.
    echo ✅ All services started successfully!
    echo.
    echo 📍 Services:
    echo    - Frontend: http://localhost:44440
    echo.
    echo Close the windows to stop the services.
    echo.
    pause
)
