@echo off
REM ════════════════════════════════════════════════════
REM  SHNN Dev Mode — hot reload on both frontend+backend
REM ════════════════════════════════════════════════════

echo.
echo  SHNN Dev Mode - Hot Reload
echo.

REM Fix corrupted node_modules
if exist "frontend\node_modules" (
    if not exist "frontend\node_modules\.package-lock.json" (
        echo Cleaning corrupted node_modules...
        rmdir /s /q frontend\node_modules 2>nul
    )
)

if not exist "frontend\node_modules" (
    echo Installing frontend dependencies...
    cd frontend
    call npm install
    cd ..
)

echo Starting backend on :8000 ...
start "SHNN Backend" cmd /c "python run.py --reload"

timeout /t 3 /nobreak > nul

echo Starting frontend dev server on :3000 ...
start "SHNN Frontend" cmd /c "cd frontend && npm run dev"

timeout /t 3 /nobreak > nul
start http://localhost:3000

echo.
echo  Backend:  http://localhost:8000
echo  Frontend: http://localhost:3000 (with hot reload)
echo.
