@echo off
cd /d "%~dp0"
python -B -X utf8 huangshan\tools\serve.py
if errorlevel 1 pause
