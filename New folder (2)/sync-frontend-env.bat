@echo off
REM Copies VITE_* lines from root .env into frontend/.env for standalone npm run dev.

set "ROOT_ENV=%~dp0.env"
set "OUT=%~dp0frontend\.env"

if not exist "%ROOT_ENV%" (
    echo ERROR: .env not found. Copy .env.example to .env first.
    exit /b 1
)

> "%OUT%" echo # Auto-synced from root .env - edit root .env, then re-run start.bat or sync-frontend-env.bat
>> "%OUT%" echo.

findstr /B /I "VITE_" "%ROOT_ENV%" >> "%OUT%" 2>nul

if errorlevel 1 (
    echo WARNING: No VITE_* variables found in .env
)

exit /b 0
