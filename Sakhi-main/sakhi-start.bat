@echo off
REM Sakhi Full-Stack Launcher - Windows Batch Version
REM This is an alternative to sakhi-start.js for direct Windows execution

echo.
echo ============================================================
echo            Sakhi - Health  Wellbeing Companion
echo                    Starting Application...
echo ============================================================
echo.

REM Check if Node.js is installed
where node >nul 2>nul
if %ERRORLEVEL% NEQ 0 (
    echo [ERROR] Node.js is not installed!
    echo.
    echo Please install Node.js first:
    echo 1. Visit: https://nodejs.org/
    echo 2. Download the LTS version
    echo 3. Run the installer
    echo 4. Restart your computer
    echo 5. Run this script again
    echo.
    echo Or read SETUP_GUIDE.md for detailed instructions.
    echo.
    pause
    exit /b 1
)

echo [INFO] Node.js detected
node --version
npm --version
echo.

REM Check if Backend/.env exists
if not exist "Backend\.env" (
    echo [WARNING] Backend\.env file not found!
    echo.
    echo Creating from template...
    if exist ".env.example" (
        copy ".env.example" "Backend\.env"
        echo [INFO] Please edit Backend\.env and add your GEMINI_API_KEY
        echo.
    ) else (
        echo [ERROR] .env.example not found. Cannot create Backend\.env
        pause
        exit /b 1
    )
)

echo [INFO] Starting Sakhi with unified launcher...
echo.
echo This will:
echo   - Install dependencies (if needed)
echo   - Initialize database
echo   - Start backend server (port 3001)
echo   - Start frontend server (port 3000)
echo.
echo Please wait...
echo.

REM Run the Node.js launcher
node sakhi-start.js

if %ERRORLEVEL% NEQ 0 (
    echo.
    echo [ERROR] Launcher failed. Try manual start:
    echo.
    echo Terminal 1 - Backend:
    echo   cd Backend
    echo   npm install
    echo   npm run dev
    echo.
    echo Terminal 2 - Frontend:
    echo   cd Frontend
    echo   npm install
    echo   npm run dev
    echo.
    pause
    exit /b 1
)

pause
