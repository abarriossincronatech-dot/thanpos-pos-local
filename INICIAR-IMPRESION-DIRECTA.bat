@echo off
chcp 65001 >nul
cd /d "%~dp0"
set "URL=file:///%~dp0index.html"
set "URL=%URL:\=/%"

echo Abriendo Bodega POS VE en modo impresión directa...
echo IMPORTANTE: Configura tu Xprinter 58mm como impresora PREDETERMINADA en Windows.
echo.

where "C:\Program Files\Google\Chrome\Application\chrome.exe" >nul 2>nul
if %errorlevel%==0 (
  start "" "C:\Program Files\Google\Chrome\Application\chrome.exe" --kiosk-printing "%URL%"
  goto :eof
)
where "C:\Program Files (x86)\Google\Chrome\Application\chrome.exe" >nul 2>nul
if %errorlevel%==0 (
  start "" "C:\Program Files (x86)\Google\Chrome\Application\chrome.exe" --kiosk-printing "%URL%"
  goto :eof
)
where "C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe" >nul 2>nul
if %errorlevel%==0 (
  start "" "C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe" --kiosk-printing "%URL%"
  goto :eof
)
where "C:\Program Files\Microsoft\Edge\Application\msedge.exe" >nul 2>nul
if %errorlevel%==0 (
  start "" "C:\Program Files\Microsoft\Edge\Application\msedge.exe" --kiosk-printing "%URL%"
  goto :eof
)

echo No se encontró Chrome o Edge. Instala uno de ellos o abre index.html normalmente.
pause
