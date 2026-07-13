@echo off
setlocal
cd /d "%~dp0"

echo ==============================================
echo   Payment Gateway - starting all services
echo ==============================================
echo.

REM ---------- 0. Ensure .env exists ----------
if not exist ".env" (
    echo .env not found - creating from .env.example...
    copy /Y ".env.example" ".env" >nul
    echo   Created .env — edit it and add your Stripe keys, then re-run start.bat.
    echo.
    pause
    exit /b 1
)

call "%~dp0sync-frontend-env.bat"
echo Synced frontend/.env from root .env
echo.

REM ---------- 1. PostgreSQL via docker compose (optional) ----------
echo [1/3] Checking PostgreSQL...
set "USE_POSTGRES=0"
where docker >nul 2>&1
if errorlevel 1 (
    echo   Docker not found - backend will use H2 in-memory database ^(dev profile^).
    echo.
) else (
    docker compose up -d
    if not errorlevel 1 (
        set "USE_POSTGRES=1"
        echo   PostgreSQL container started - switching backend to postgres profile.
    ) else (
        echo   docker compose failed - backend will use H2 in-memory database.
        echo.
    )
)

REM ---------- 2. Frontend dependency install ----------
echo [2/3] Ensuring frontend dependencies are installed...
if not exist "frontend\node_modules" (
    pushd frontend
    call npm install
    popd
) else (
    echo   node_modules already present - skipping npm install.
)
echo.

REM ---------- 3. Launch backend + frontend ----------
echo [3/3] Launching backend and frontend in new windows...
if "%USE_POSTGRES%"=="1" (
    start "PayGate Backend" cmd /k "cd /d ""%~dp0backend"" && call ""%~dp0load-env.bat"" && set SPRING_PROFILES_ACTIVE=postgres && .\mvnw.cmd spring-boot:run"
) else (
    start "PayGate Backend" cmd /k "cd /d ""%~dp0backend"" && call ""%~dp0load-env.bat"" && set SPRING_PROFILES_ACTIVE=dev && .\mvnw.cmd spring-boot:run"
)
start "PayGate Frontend" cmd /k "cd /d ""%~dp0frontend"" && npm run dev"

echo.
echo ==============================================
echo   All started.
echo   Backend  : http://localhost:8080/swagger-ui/index.html
echo   Frontend : http://localhost:5173
echo.
if "%USE_POSTGRES%"=="1" (
    echo   Database : PostgreSQL ^(docker^)
) else (
    echo   Database : H2 in-memory ^(dev profile^)
)
echo   Run stop.bat to shut everything down.
echo ==============================================
endlocal
