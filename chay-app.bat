@echo off
chcp 65001 >nul
cd /d "%~dp0"
set PORT=8765
echo.
echo  Revit Residence Lab dang chay tai http://localhost:%PORT%
echo  Dong cua so nay de tat app.
echo.
start "" "http://localhost:%PORT%/#hom-nay"
where python >nul 2>nul && (python -m http.server %PORT% --bind 127.0.0.1 -d app & goto :eof)
where py >nul 2>nul && (py -m http.server %PORT% --bind 127.0.0.1 -d app & goto :eof)
echo Khong tim thay Python. Cai tu https://www.python.org/downloads/ roi chay lai.
pause
