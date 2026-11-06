@echo off
setlocal
cd /d "%~dp0"
title SkillBridge Launcher

where node >nul 2>nul
if errorlevel 1 (
  echo Node.js is not installed.
  echo Please install the Node.js LTS version from https://nodejs.org/ and then double-click this file again.
  echo.
  pause
  exit /b 1
)

where npm >nul 2>nul
if errorlevel 1 (
  echo npm was not found. Please reinstall Node.js LTS from https://nodejs.org/.
  echo.
  pause
  exit /b 1
)

if not exist "node_modules\vite\bin\vite.js" (
  echo First-time setup: installing project dependencies. This needs an internet connection and may take a few minutes.
  call npm install --no-audit --no-fund
  if errorlevel 1 (
    echo.
    echo Dependency installation failed. Check your internet connection and try again.
    pause
    exit /b 1
  )
)

if not exist "node_modules\express\index.js" (
  echo Backend dependencies are missing. Installing dependencies...
  call npm install --no-audit --no-fund
  if errorlevel 1 (
    echo Dependency installation failed. Check your internet connection and try again.
    pause
    exit /b 1
  )
)

echo Starting SkillBridge backend and frontend...
start "SkillBridge Backend - keep this window open" cmd /k "cd /d ""%~dp0"" && npm run start:server"
timeout /t 3 /nobreak >nul
start "SkillBridge Frontend - keep this window open" cmd /k "cd /d ""%~dp0"" && npm run dev -- --host 127.0.0.1"
timeout /t 5 /nobreak >nul
start "" "http://localhost:5173"
echo.
echo SkillBridge is opening in your browser.
echo Keep both black terminal windows open while using the project.
echo Close those windows when you finish.
echo.
endlocal
