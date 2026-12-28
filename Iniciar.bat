@echo off
cd /d "%~dp0"
python -c "import flask" 2>nul
if errorlevel 1 (
 python -m pip install -r requirements.txt
 if errorlevel 1 goto end
)
start "" cmd /c "timeout /t 2 /nobreak >nul & start http://127.0.0.1:5098/"
python app.py
:end
pause
