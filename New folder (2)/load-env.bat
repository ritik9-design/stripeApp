@echo off
REM Loads variables from .env into the current cmd session.
REM Usage:  call load-env.bat

set "ENV_FILE=%~dp0.env"

if not exist "%ENV_FILE%" (
    echo ERROR: .env not found at %ENV_FILE%
    echo        Copy .env.example to .env and add your keys.
    exit /b 1
)

for /f "usebackq eol=# tokens=1,* delims==" %%a in ("%ENV_FILE%") do (
    if not "%%a"=="" (
        set "%%a=%%b"
    )
)

exit /b 0
