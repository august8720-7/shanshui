@echo off
cd /d "%~dp0"
python -B -X utf8 tools\verify_l4.py %*
if errorlevel 1 (
  if "%~1"=="" pause
  exit /b 1
)
