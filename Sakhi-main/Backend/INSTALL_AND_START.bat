@echo off
color 0A
title AWS Bedrock Chatbot Server

echo.
echo ============================================================================
echo    AWS BEDROCK CHATBOT - AUTOMATIC SETUP AND START
echo ============================================================================
echo.
echo This script will:
echo   1. Install dependencies (npm install)
echo   2. Build TypeScript code (npm run build)
echo   3. Start the server (npm run dev)
echo.
echo Please wait...
echo.

cd /d "%~dp0"

echo [Step 1/3] Installing dependencies...
echo ============================================================================
call npm install
if errorlevel 1 (
    echo.
    echo ERROR: Failed to install dependencies!
    echo.
    pause
    exit /b 1
)
echo.
echo SUCCESS: Dependencies installed!
echo.

echo [Step 2/3] Building TypeScript code...
echo ============================================================================
call npm run build
if errorlevel 1 (
    echo.
    echo ERROR: Failed to build!
    echo.
    pause
    exit /b 1
)
echo.
echo SUCCESS: Build completed!
echo.

echo [Step 3/3] Starting server...
echo ============================================================================
echo.
echo.
echo ============================================================================
echo.
echo    SERVER IS STARTING...
echo.
echo    Your chatbot will be available at:
echo.
echo       Backend API:        http://localhost:3001
echo       Chatbot Endpoint:   http://localhost:3001/api/chatbot/chat
echo.
echo    AI Provider: AWS Bedrock (Amazon Nova Lite)
echo.
echo    Keep this window open! Press Ctrl+C to stop the server.
echo.
echo ============================================================================
echo.

call npm run dev

pause
