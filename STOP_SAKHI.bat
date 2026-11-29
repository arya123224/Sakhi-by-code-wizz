@echo off
color 0C
title Stop All Sakhi Servers

echo.
echo ============================================================================
echo                      STOPPING ALL SAKHI SERVERS
echo ============================================================================
echo.
echo Killing processes on ports 3000, 3001, and 3002...
echo.

REM Kill port 3000
for /f "tokens=5" %%a in ('netstat -ano ^| findstr :3000') do (
    echo Stopping process on port 3000 (PID %%a)...
    taskkill /F /PID %%a
)

REM Kill port 3001
for /f "tokens=5" %%a in ('netstat -ano ^| findstr :3001') do (
    echo Stopping process on port 3001 (PID %%a)...
    taskkill /F /PID %%a
)

REM Kill port 3002
for /f "tokens=5" %%a in ('netstat -ano ^| findstr :3002') do (
    echo Stopping process on port 3002 (PID %%a)...
    taskkill /F /PID %%a
)

echo.
echo ============================================================================
echo                         ALL SERVERS STOPPED
echo ============================================================================
echo.
echo You can now run START_SAKHI_COMPLETE.bat again
echo.
pause
