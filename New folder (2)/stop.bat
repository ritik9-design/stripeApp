@echo off
setlocal
cd /d "%~dp0"

echo ==============================================
echo   Payment Gateway - stopping all services
echo ==============================================
echo.

REM ---------- 1. Close the labeled cmd windows ----------
echo [1/3] Closing backend / frontend windows...
taskkill /FI "WINDOWTITLE eq PayGate Backend*"  /T /F >nul 2>&1
taskkill /FI "WINDOWTITLE eq PayGate Frontend*" /T /F >nul 2>&1
taskkill /FI "WINDOWTITLE eq Administrator: PayGate Backend*"  /T /F >nul 2>&1
taskkill /FI "WINDOWTITLE eq Administrator: PayGate Frontend*" /T /F >nul 2>&1

REM ---------- 2. Kill anything still listening on 8080 / 5173 ----------
echo [2/3] Freeing ports 8080 (backend) and 5173 (frontend)...
for /f "tokens=5" %%a in ('netstat -ano ^| findstr :8080 ^| findstr LISTENING') do (
    taskkill /PID %%a /F >nul 2>&1
)
for /f "tokens=5" %%a in ('netstat -ano ^| findstr :5173 ^| findstr LISTENING') do (
    taskkill /PID %%a /F >nul 2>&1
)

REM ---------- 3. Stop PostgreSQL ----------
echo [3/3] Stopping PostgreSQL container...
where docker >nul 2>&1
if errorlevel 1 (
    echo   Docker not found - skipping.
) else (
    docker compose down
)

echo.
echo ==============================================
echo   All services stopped.
echo ==============================================
endlocal
