@echo off
chcp 65001 >nul
cd /d "%~dp0"
start "" "index.html"
echo.
echo Bodega POS VE - Caja clara
echo.
echo Si el navegador no abre, arrastra index.html a Chrome, Edge o Firefox.
echo.
timeout /t 5 >nul
