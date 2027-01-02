@echo off
chcp 65001 >nul
echo === CAI DAT TU CHAY JABIL AUTO SYNC HANG NGAY ===
echo.
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0setup_daily_task.ps1"
echo.
pause
