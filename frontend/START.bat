@echo off
REM Frontend Startup Script for Windows

echo ==================================================
echo 🎨 AI SQL Agent - Frontend Startup
echo ==================================================
echo.
echo 📂 Starting web server on port 8000...
echo.
echo Frontend will be available at:
echo   - http://localhost:8000
echo   - http://192.168.1.6:8000
echo.
echo Make sure backend is running at:
echo   - http://192.168.1.6:5000
echo.
echo Press Ctrl+C to stop the server
echo.
echo ==================================================
echo.

REM Change to public folder and start server from there
cd public
python -m http.server 8000

pause
