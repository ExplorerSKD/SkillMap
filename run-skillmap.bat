@echo off
setlocal EnableExtensions
cd /d "%~dp0"
title SkillMap Dev Server

echo ========================================
echo   Starting SkillMap (http://localhost:3000)
echo ========================================
echo.

where node >nul 2>nul
if errorlevel 1 (
  echo [ERROR] Node.js is not installed or not in PATH.
  echo Install Node.js 18+ from https://nodejs.org/ and try again.
  pause
  exit /b 1
)

where npm >nul 2>nul
if errorlevel 1 (
  echo [ERROR] npm is not available in PATH.
  pause
  exit /b 1
)

if not exist ".env.local" (
  if not exist ".env" (
    echo [WARN] Neither .env.local nor .env was found.
    echo        Create .env.local with GEMINI_API_KEY, NVIDIA_API_KEY, or GROQ_API_KEY for AI features.
    echo.
  )
)

if not exist "node_modules" (
  echo Installing dependencies ^(node_modules not found^)...
  call npm install
  if errorlevel 1 (
    echo.
    echo [ERROR] npm install failed.
    pause
    exit /b 1
  )
  echo.
)

netstat -ano | findstr /R /C:":3000 .*LISTENING" >nul 2>nul
if not errorlevel 1 (
  echo SkillMap is already listening on http://localhost:3000
  start "" "http://localhost:3000"
  echo Opening http://localhost:3000 in your browser...
  ping -n 3 127.0.0.1 >nul
  exit /b 0
)

echo Launching Next.js dev server on http://localhost:3000 ...
echo Press Ctrl+C in this window to stop the server.
echo.

start "" /min powershell -NoProfile -Command "Start-Sleep 4; Start-Process 'http://localhost:3000'"
call npm run dev

if errorlevel 1 (
  echo.
  echo [ERROR] SkillMap dev server stopped with an error.
  pause
  exit /b 1
)

endlocal
