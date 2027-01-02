@echo off
title Sword Isles on your Wi-Fi
cd /d "%~dp0"
where node >nul 2>nul || (echo Node.js is needed. Get it from https://nodejs.org , install it, then open this file again. & pause & exit /b)
start "" /min cmd /c "timeout /t 2 >nul & start http://localhost:8080"
node play-on-wifi.mjs
pause
