@echo off
setlocal
cd /d "%~dp0"

if not exist "backend\.venv\Scripts\python.exe" (
    echo [ERROR] Backend environment is missing.
    echo Install backend dependencies first.
    pause
    exit /b 1
)

"backend\.venv\Scripts\python.exe" runtime.py %*
set "RESULT=%ERRORLEVEL%"

if not "%RESULT%"=="0" pause
exit /b %RESULT%
