@echo off
chcp 65001 >nul
cd /d "%~dp0"
echo.
echo ============================================================
echo  ThanPos · Acceso directo con impresion sin dialogo
echo ============================================================
echo.
echo Pegue la URL de Vercel cuando se le pida (ej. https://thanpos.vercel.app).
echo Si la deja en blanco se abre el index.html local.
echo.
set /p "URL=URL de ThanPos (Vercel): "
if "%URL%"=="" set "URL=file:///%~dp0index.html"
echo.
echo IMPORTANTE: configure su impresora 58 mm como PREDETERMINADA en Windows.
echo.

where "C:\Program Files\Google\Chrome\Application\chrome.exe" >nul 2>nul
if %errorlevel%==0 (
  start "" "C:\Program Files\Google\Chrome\Application\chrome.exe" --kiosk-printing --new-window "%URL%"
  goto :eof
)
where "C:\Program Files (x86)\Google\Chrome\Application\chrome.exe" >nul 2>nul
if %errorlevel%==0 (
  start "" "C:\Program Files (x86)\Google\Chrome\Application\chrome.exe" --kiosk-printing --new-window "%URL%"
  goto :eof
)
where "C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe" >nul 2>nul
if %errorlevel%==0 (
  start "" "C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe" --kiosk-printing --new-window "%URL%"
  goto :eof
)
where "C:\Program Files\Microsoft\Edge\Application\msedge.exe" >nul 2>nul
if %errorlevel%==0 (
  start "" "C:\Program Files\Microsoft\Edge\Application\msedge.exe" --kiosk-printing --new-window "%URL%"
  goto :eof
)

echo No se encontro Chrome ni Edge. Abra index.html manualmente.
pause
