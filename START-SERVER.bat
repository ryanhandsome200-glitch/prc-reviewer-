@echo off
title PRC Nurse Review Server
cd /d "%~dp0"

if not exist "node_modules" (
  echo Installing dependencies...
  call npm install
)

if "%ADMIN_PASSWORD%"=="" set ADMIN_PASSWORD=admin123
echo.
echo Starting server...
echo Admin dashboard: http://localhost:3000/admin.html
echo Main app:         http://localhost:3000
echo.
echo Press Ctrl+C to stop the server.
echo.
node server.js
pause
