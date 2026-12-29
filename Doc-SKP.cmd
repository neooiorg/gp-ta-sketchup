@echo off
cd /d "%~dp0"
py -3 -c "import numpy" 2>nul || py -3 -m pip install --user -r requirements.txt
if errorlevel 1 goto err
py -3 server.py --reader
:err
pause
