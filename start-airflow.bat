@echo off
REM CricketService - Start Airflow (Windows)
REM Starts the local Airflow in Docker (CricketService.Airflow) and opens the UI when it is ready.
REM Parameter: --silent (no console output; problems are written to CricketService.Airflow\startup.log)

set SILENT_MODE=false
for %%A in (%*) do (
    if /i "%%A"=="--silent" set SILENT_MODE=true
)

set AIRFLOW_URL=http://localhost:8080
set AIRFLOW_LOG=%~dp0CricketService.Airflow\startup.log

docker info >nul 2>&1
if %ERRORLEVEL% neq 0 (
    echo Docker is not running. Start Docker Desktop and try again.> "%AIRFLOW_LOG%"
    if "%SILENT_MODE%"=="false" (
        echo Docker is not running. Start Docker Desktop and try again.
        pause
    )
    exit /b 1
)

cd /d "%~dp0CricketService.Airflow"

if "%SILENT_MODE%"=="false" echo Starting Airflow in Docker (the first start downloads the image and can take a few minutes)...
docker-compose up -d > "%AIRFLOW_LOG%" 2>&1
if %ERRORLEVEL% neq 0 (
    if "%SILENT_MODE%"=="false" (
        type "%AIRFLOW_LOG%"
        echo Airflow failed to start.
        pause
    )
    exit /b 1
)

REM Wait up to ~5 minutes for the webserver health endpoint
if "%SILENT_MODE%"=="false" echo Waiting for Airflow to become ready...
for /l %%i in (1,1,60) do (
    curl -s -f "%AIRFLOW_URL%/health" >nul 2>&1 && goto ready
    ping -n 6 127.0.0.1 >nul
)
echo Airflow did not become healthy in time. Check: docker-compose logs airflow>> "%AIRFLOW_LOG%"
if "%SILENT_MODE%"=="false" (
    echo Airflow did not become healthy in time. Check: docker-compose logs airflow
    pause
)
exit /b 1

:ready
start "" "%AIRFLOW_URL%"

if "%SILENT_MODE%"=="false" (
    echo.
    echo Airflow is running: %AIRFLOW_URL%  ^(login: admin / admin^)
    echo DAGs folder: CricketService.Airflow\dags
    echo Stop it with: docker-compose down   ^(in CricketService.Airflow^)
    echo.
    pause
)
