@echo off
cd /d "%~dp0"
python -B -X utf8 tools\open_dot.py
if errorlevel 1 pause
