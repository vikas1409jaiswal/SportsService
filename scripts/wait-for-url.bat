@echo off
REM Waits until a URL answers with a success status (HTTP 2xx/3xx), i.e. the service is really up.
REM Usage: wait-for-url.bat <url> [timeoutSeconds]     (default timeout: 120)
REM Exit code: 0 = healthy, 1 = still not healthy after the timeout
setlocal
set "URL=%~1"
set "MAXSEC=%~2"
if "%MAXSEC%"=="" set "MAXSEC=120"
set /a WAITED=0

:loop
curl -s -f -o nul --max-time 5 "%URL%" >nul 2>&1
if %ERRORLEVEL%==0 exit /b 0
if %WAITED% geq %MAXSEC% exit /b 1
REM ping is used as the sleep because timeout.exe refuses to run when input is redirected
ping -n 3 127.0.0.1 >nul
set /a WAITED+=2
goto loop
