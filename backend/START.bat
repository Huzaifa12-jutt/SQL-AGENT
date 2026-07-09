@echo off
REM Backend Startup Script for Windows

echo ==================================================
echo 🚀 AI SQL Agent - Backend Startup
echo ==================================================
echo.
echo 📋 Checking Python installation...
python --version

echo.
echo 📦 Installing dependencies...
pip install -r requirements.txt

echo.
echo ==================================================
echo ✅ Setup complete! Starting server...
echo ==================================================
echo.
echo Server will run on: http://192.168.1.6:5000
echo.
echo Test endpoints:
echo   - http://192.168.1.6:5000/api/health
echo   - http://192.168.1.6:5000/api/status
echo.
echo To connect from another device, use:
echo   - http://192.168.1.6:5000 (replace with your laptop IP)
echo.
echo Press Ctrl+C to stop the server
echo.
echo ==================================================
echo.

REM Start the server
python app.py

pause
#!/bin/bash
# Backend Startup Script

echo "=================================================="
echo "🚀 AI SQL Agent - Backend Startup"
echo "=================================================="
echo ""
echo "📋 Checking Python installation..."
python --version

echo ""
echo "📦 Installing dependencies..."
pip install -r requirements.txt

echo ""
echo "=================================================="
echo "✅ Setup complete! Starting server..."
echo "=================================================="
echo ""
echo "Server will run on: http://192.168.1.6:5000"
echo ""
echo "Test endpoints:"
echo "  - http://192.168.1.6:5000/api/health"
echo "  - http://192.168.1.6:5000/api/status"
echo ""
echo "To connect from another device, use:"
echo "  - http://192.168.1.6:5000 (replace with your laptop IP)"
echo ""
echo "Press Ctrl+C to stop the server"
echo ""
echo "=================================================="
echo ""

# Start the server
python app.py
