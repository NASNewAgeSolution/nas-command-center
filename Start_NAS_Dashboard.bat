@echo off
title NAS Command Center - New Age Solutions
echo Starting New Age Solutions (NAS) Command Center...
set NAS_PORT=8765
set NAS_OPEN_BROWSER=1
python "%~dp0server.py"
pause
