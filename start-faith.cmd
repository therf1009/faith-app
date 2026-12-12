@echo off
rem Starts FAITH on this computer. Double-click it. Close the window or press Ctrl+C to stop.
setlocal
title FAITH
cd /d "%~dp0"

where node >nul 2>nul
if errorlevel 1 (
  echo Node.js is not installed. Get version 24 from https://nodejs.org
  goto fail
)
node -e "process.exit(Number(process.versions.node.split('.')[0]) >= 24 ? 0 : 1)"
if errorlevel 1 (
  echo FAITH needs Node.js 24 or newer. This is version:
  node --version
  goto fail
)

rem The port comes from Windows, then from .env, then it is 4318.
for /f "delims=" %%p in ('node --env-file-if-exists^=.env -p "process.env.PORT || 4318"') do set "PORT=%%p"

rem The page opens once the server has had a moment to start.
if not defined FAITH_NO_BROWSER start "" /min cmd /c "ping -n 4 127.0.0.1 >nul & start http://127.0.0.1:%PORT%"
node --env-file-if-exists=.env islands/server.mjs
if not errorlevel 1 exit /b 0

:fail
echo.
pause
exit /b 1
