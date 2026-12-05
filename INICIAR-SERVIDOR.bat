@echo off
chcp 65001 >nul
cd /d "%~dp0"
echo.
echo Bodega POS VE - Servidor local para tel?fono/red
echo.
echo Abre en este PC: http://localhost:8080
echo En tu tel?fono (misma WiFi), usa la IP de esta PC: http://TU-IP:8080
echo.
echo Para ver tu IP: abre otra ventana y ejecuta ipconfig
echo Presiona Ctrl+C para detener el servidor.
echo.
where python >nul 2>nul
if %errorlevel%==0 (
  python -m http.server 8080
) else (
  where py >nul 2>nul
  if %errorlevel%==0 (
    py -m http.server 8080
  ) else (
    echo No se encontr? Python. Puedes usar otra app de servidor local.
    echo Alternativa: abre index.html directamente (sin modo instalable PWA).
    pause
  )
)
