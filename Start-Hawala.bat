@echo off
cd /d "%~dp0"
if not exist ".env" (
  echo Copy your existing .env into this folder first.
  pause
  exit /b 1
)
start "" http://127.0.0.1:8787/
node server.mjs
pause
