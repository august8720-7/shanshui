@echo off
cd /d "%~dp0"
python -B -X utf8 tools\open_suite.py %*
if errorlevel 1 pause
