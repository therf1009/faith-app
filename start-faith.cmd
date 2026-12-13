@echo off
rem Starts FAITH on this computer. Double-click it. Close the window or press Ctrl+C to stop.
setlocal
title FAITH - Phase 3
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

rem Only this copy of FAITH can open the browser, after its port is ready.
node --env-file-if-exists=.env islands/server.mjs --open
if not errorlevel 1 exit /b 0

:fail
echo.
pause
exit /b 1
