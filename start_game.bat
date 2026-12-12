@echo off
cd /d "%~dp0"
where py >nul 2>nul
if %errorlevel%==0 (
  py run_local.py
) else (
  python run_local.py
)
if errorlevel 1 (
  echo.
  echo Could not start. Install Python 3 from python.org, then try again.
  pause
)
