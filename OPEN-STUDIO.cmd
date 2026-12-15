@echo off
title wouroud-dev studio (keep this window open)
cd /d "%~dp0"
start "" http://localhost:4848
node app\server.mjs
pause
