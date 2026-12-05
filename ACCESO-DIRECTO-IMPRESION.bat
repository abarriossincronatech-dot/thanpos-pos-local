@echo off
setlocal EnableExtensions
chcp 65001 >nul
cd /d "%~dp0"

set "CFG=%~dp0thanpos-url.txt"
set "STARTUP=%APPDATA%\Microsoft\Windows\Start Menu\Programs\Startup"
set "STARTCMD=%STARTUP%\ThanPos-Inicio-Automatico.cmd"

echo.
echo ============================================================
echo  ThanPos - Impresion directa (sin ventana emergente)
echo ============================================================
echo.

rem ---- URL guardada ----
if exist "%CFG%" (
  set /p URL=<"%CFG%"
) else (
  set "URL="
)
if "%URL%"=="" (
  set "URL=https://thanpos-pos-local.vercel.app"
  >"%CFG%" echo %URL%
  echo URL configurada automaticamente: %URL%
  echo (Para cambiarla, borre el archivo thanpos-url.txt y vuelva a abrir este acceso)
  echo.
)

rem ---- Auto inicio con Windows ----
if not exist "%STARTCMD%" (
  echo Instalando inicio automatico con Windows...
  >"%STARTCMD%" echo @echo off
  >>"%STARTCMD%" echo start "" "%~f0" --silent
  echo Listo: se abrira automaticamente al encender la PC.
  echo (archivo: %STARTCMD%)
  echo.
) else (
  echo Inicio automatico: ya instalado.
  echo.
)

rem ---- Buscar navegador (Chrome/Edge) ----
set "BROWSER="
if exist "C:\Program Files\Google\Chrome\Application\chrome.exe" set "BROWSER=C:\Program Files\Google\Chrome\Application\chrome.exe"
if "%BROWSER%"=="" if exist "C:\Program Files (x86)\Google\Chrome\Application\chrome.exe" set "BROWSER=C:\Program Files (x86)\Google\Chrome\Application\chrome.exe"
if "%BROWSER%"=="" if exist "%LOCALAPPDATA%\Google\Chrome\Application\chrome.exe" set "BROWSER=%LOCALAPPDATA%\Google\Chrome\Application\chrome.exe"
if "%BROWSER%"=="" if exist "C:\Program Files\Microsoft\Edge\Application\msedge.exe" set "BROWSER=C:\Program Files\Microsoft\Edge\Application\msedge.exe"
if "%BROWSER%"=="" if exist "C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe" set "BROWSER=C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe"
if "%BROWSER%"=="" if exist "%LOCALAPPDATA%\Microsoft\Edge\Application\msedge.exe" set "BROWSER=%LOCALAPPDATA%\Microsoft\Edge\Application\msedge.exe"

if "%BROWSER%"=="" (
  echo No se encontro Chrome ni Edge.
  echo Instale Google Chrome o Microsoft Edge y vuelva a abrir este archivo.
  echo Ruta esperada: C:\Program Files\Google\Chrome\Application\chrome.exe
  echo.
  pause
  exit /b 1
)

echo Navegador: %BROWSER%
echo URL: %URL%
echo.
echo IMPORTANTE: configure su impresora termica como PREDETERMINADA en Windows.
echo.

start "" "%BROWSER%" --kiosk-printing --app="%URL%"
if /I not "%~1"=="--silent" (
  echo ThanPos abierto en modo impresion directa.
  timeout /t 3 >nul
)
exit /b 0
