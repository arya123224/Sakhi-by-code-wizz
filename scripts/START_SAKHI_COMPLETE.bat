@echo off
color 0A
title Sakhi Complete Launcher - Backend + Frontend

echo.
echo ============================================================================
echo                    SAKHI - COMPLETE APPLICATION LAUNCHER
echo ============================================================================
echo.
echo [STEP 1] Checking for existing servers...
echo.

REM Kill any existing Node processes on ports 3000 and 3001
for /f "tokens=5" %%a in ('netstat -ano ^| findstr :3000') do (
    taskkill /F /PID %%a >nul 2>nul
)
for /f "tokens=5" %%a in ('netstat -ano ^| findstr :3001') do (
    taskkill /F /PID %%a >nul 2>nul
)

echo [OK] Existing servers stopped (if any)
timeout /t 2 /nobreak >nul

echo.
echo [STEP 2] Starting Sakhi servers...
echo   - Backend Server (Port 3001)
echo   - Frontend App (Port 3002)
echo.

set "ROOT_DIR=%~dp0.."
if exist "%~dp0Backend" set "ROOT_DIR=%~dp0"
cd /d "%ROOT_DIR%"

REM Check Node.js
where node >nul 2>nul
if errorlevel 1 (
    echo ERROR: Node.js not found!
    echo Please install Node.js from https://nodejs.org/
    pause
    exit /b 1
)

REM Start Backend
echo [1/2] Starting Backend Server...
start "Sakhi Backend - Port 3001" cmd /k "cd /d "%ROOT_DIR%\Backend" && echo Starting Sakhi Backend... && npm run dev"
timeout /t 5 /nobreak >nul

REM Start Frontend
echo [2/2] Starting Frontend App...
start "Sakhi Frontend - Port 3002" cmd /k "cd /d "%ROOT_DIR%\Frontend" && echo Starting Sakhi Frontend... && npm run dev"

echo.
echo ============================================================================
echo                              STARTING SAKHI...
echo ============================================================================
echo.
echo Two windows opened:
echo   [1] Backend Server (API + Chatbot)
echo   [2] Frontend App (UI + Pages)
echo.
echo Waiting for servers to start (15 seconds)...
timeout /t 15 /nobreak

echo.
echo [STEP 3] Opening Sakhi in browser...
start http://localhost:3002

echo.
echo ============================================================================
echo                           SAKHI IS NOW RUNNING!
echo ============================================================================
echo.
echo Backend API: http://localhost:3001/api
echo Frontend App: http://localhost:3002
echo.
echo Chatbot (Sia): Connected to AWS Bedrock API
echo.
echo Features Available:
echo   - Landing Page
echo   - Signup / Login
echo   - Dashboard with Sia chatbot
echo   - Cycle Tracking
echo   - Health Tools
echo.
echo To stop Sakhi: Close both server windows
echo                or run this script again (auto-cleanup)
echo.
echo ============================================================================
echo.
pause
