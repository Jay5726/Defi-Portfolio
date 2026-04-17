@echo off
TITLE DeFi Portfolio Local Server
cd /d "%~dp0"
echo ====================================================
echo   Starting DeFi Portfolio Web Server...
echo ====================================================
echo.
echo   Go to: http://localhost:8088/index.html
echo.
echo   (Press CTRL+C or close the window to stop)
echo ====================================================
echo.

python -m http.server 8088

if %ERRORLEVEL% neq 0 (
    echo.
    echo [!] Python failed. Trying Node.js npx...
    npx http-server -p 8088 -c-1
)

echo.
echo Server has been stopped.
pause
