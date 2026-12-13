@echo off
setlocal
title FAITH - Artist and brand demo
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 goto missing
node -e "process.exit(Number(process.versions.node.split('.')[0]) >= 24 ? 0 : 1)"
if errorlevel 1 goto missing
echo A new fictional artist and brand will be ready in a moment.
echo Use the sign-in details below in two separate browser profiles.
echo The regular demo uses the same port. Stop it first.
node islands/walkthrough.mjs --pair --open
if not errorlevel 1 exit /b 0
pause
exit /b 1
:missing
echo FAITH needs Node.js 24 or newer.
pause
exit /b 1
