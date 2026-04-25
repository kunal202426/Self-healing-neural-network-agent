@echo off
REM ════════════════════════════════════════════════════
REM  SHNN — Self-Healing Neural Network
REM  Start Script (Windows)
REM ════════════════════════════════════════════════════

echo.
echo  ╔══════════════════════════════════════════════╗
echo  ║  SHNN - Self-Healing Neural Network          ║
echo  ╚══════════════════════════════════════════════╝
echo.

REM ── Fix corrupted node_modules if needed ──────────
if exist "frontend\node_modules" (
    if not exist "frontend\node_modules\.package-lock.json" (
        echo [!] Detected corrupted node_modules. Cleaning...
        rmdir /s /q frontend\node_modules 2>nul
    )
)

REM ── Install frontend deps if needed ───────────────
if not exist "frontend\node_modules" (
    echo [1/4] Installing frontend dependencies...
    cd frontend
    call npm install
    if errorlevel 1 (
        echo [ERROR] npm install failed. Trying with clean cache...
        call npm cache clean --force
        call npm install
    )
    cd ..
    echo.
) else (
    echo [1/4] Frontend dependencies OK.
)

REM ── Build frontend if dist doesn't exist ──────────
if not exist "frontend\dist\index.html" (
    echo [2/4] Building frontend...
    cd frontend
    call npm run build
    cd ..
    echo.
) else (
    echo [2/4] Frontend build OK.
)

REM ── Check Python deps ─────────────────────────────
echo [3/4] Checking Python dependencies...
pip install -r requirements.txt -q 2>nul
echo.

REM ── Start backend (serves both API + frontend) ────
echo [4/4] Starting SHNN server...
echo.
echo  ╔══════════════════════════════════════════════╗
echo  ║  Dashboard: http://localhost:8000             ║
echo  ║  API:       http://localhost:8000/api/status  ║
echo  ║  WebSocket: ws://localhost:8000/ws            ║
echo  ╚══════════════════════════════════════════════╝
echo.
echo  Opening browser in 3 seconds...

timeout /t 3 /nobreak > nul
start http://localhost:8000

python run.py
