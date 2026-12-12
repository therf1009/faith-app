@echo off
setlocal
title FAITH - Temporary fictional demo
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 goto missing
node -e "process.exit(Number(process.versions.node.split('.')[0]) >= 24 ? 0 : 1)"
if errorlevel 1 goto missing
echo This is the temporary demo. Use invented details only.
echo Open http://127.0.0.1:4319/#create and stop with Ctrl+C.
if not defined FAITH_NO_BROWSER start "" /min cmd /c "ping -n 4 127.0.0.1 >nul & start http://127.0.0.1:4319/#create"
node islands/walkthrough.mjs
if not errorlevel 1 exit /b 0
pause
exit /b 1
:missing
echo FAITH needs Node.js 24 or newer.
pause
exit /b 1
