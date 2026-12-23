@echo off
REM CricketService - Start All Services Script (Windows)
REM This script starts the databases, backend API, and frontend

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
    set UI_PATH=/players-comparison
)

if "%SILENT_MODE%"=="false" (
    echo.
    echo 🚀 Starting CricketService Application...
    echo.
)

REM Start Docker containers for databases
if "%SILENT_MODE%"=="false" echo 📦 Starting PostgreSQL databases...
docker-compose up -d cricket-service-database hangfire-database >nul 2>&1

REM Wait for databases to be ready
if "%SILENT_MODE%"=="false" echo ⏳ Waiting for databases to initialize...
timeout /t 5 /nobreak >nul

REM Start backend API in new window
if "%SILENT_MODE%"=="false" (
    echo 🔧 Starting Backend API on port 5001...
    start "CricketService Backend API" cmd /k "cd CricketService.Api && dotnet run"
) else (
    start "" /min cmd /c "cd CricketService.Api && dotnet run >nul 2>&1"
)

REM Start frontend in new window
if "%SILENT_MODE%"=="false" (
    echo 🎨 Starting Frontend, UI %UI_VERSION%...
    start "CricketService Frontend" cmd /k "cd %UI_DIR% && %UI_CMD%"
) else (
    start "" /min cmd /c "cd %UI_DIR% && %UI_CMD% >nul 2>&1"
)

REM Both are starting in parallel; wait until each one really answers before opening it
if "%SILENT_MODE%"=="false" echo ⏳ Waiting for the API to be healthy...
call "%~dp0scripts\wait-for-url.bat" http://localhost:5001/swagger/v1/swagger.json 180
if errorlevel 1 (
    set API_OK=false
    if "%SILENT_MODE%"=="false" echo ❌ the API did not become healthy in time - not opening it. Check its window / logs.
) else (
    set API_OK=true
)
if "%SILENT_MODE%"=="false" echo ⏳ Waiting for the frontend to be healthy...
call "%~dp0scripts\wait-for-url.bat" http://localhost:44440 180
if errorlevel 1 (
    set UI_OK=false
    if "%SILENT_MODE%"=="false" echo ❌ the frontend did not become healthy in time - not opening it. Check its window / logs.
) else (
    set UI_OK=true
)

if "%API_OK%"=="true" (
    if "%SILENT_MODE%"=="false" echo 🔧 Opening Backend Swagger UI in Chrome...
    start "" "chrome.exe" --incognito --new-window "http://localhost:5001/swagger/index.html" --user-data-dir="%TEMP%\CricketService-Chrome"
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
    echo    - Backend API: http://localhost:5001
    echo    - Frontend: http://localhost:44440
    echo    - PostgreSQL (Cricket DB): localhost:5440
    echo    - PostgreSQL (Hangfire DB): localhost:5441
    echo.
    echo Services are running in separate windows.
    echo Close the windows to stop the services.
    echo.
    pause
)
