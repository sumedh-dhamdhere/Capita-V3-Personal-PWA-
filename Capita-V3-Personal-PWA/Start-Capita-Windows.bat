@echo off
setlocal
cd /d "%~dp0"
where py >nul 2>nul
if %errorlevel%==0 goto use_py
where python >nul 2>nul
if %errorlevel%==0 goto use_python
echo Python was not found.
echo Install Python 3 from https://www.python.org/downloads/ and run this file again.
pause
exit /b 1

:use_py
start "" /b py -m http.server 8000
goto open_app

:use_python
start "" /b python -m http.server 8000
goto open_app

:open_app
timeout /t 2 /nobreak >nul
start "" http://localhost:8000/index.html
echo Capita is running at http://localhost:8000/index.html
echo Keep this window open while using the local app. Press Ctrl+C here to stop the server.
pause >nul
