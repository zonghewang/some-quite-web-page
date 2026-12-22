@echo off
rem ============================================================
rem  DWG to DXF batch converter (ODA File Converter launcher)
rem  Drag a folder onto this file, or just double click it.
rem  Real logic lives in convert.ps1 next to this file.
rem  All lines are single-line on purpose: no multi-line if blocks,
rem  so LF-only line endings still parse correctly.
rem ============================================================
chcp 65001 >nul
setlocal
title DWG to DXF (ODA File Converter)
set "PS=powershell.exe"
where pwsh >nul 2>nul
if not errorlevel 1 set "PS=pwsh.exe"
"%PS%" -NoProfile -ExecutionPolicy Bypass -File "%~dp0convert.ps1" %*
set "RC=%ERRORLEVEL%"
echo.
if not "%RC%"=="0" echo [exit code %RC%] something failed, read the messages above.
if "%RC%"=="0" echo Finished.
echo Press any key to close this window.
pause >nul
exit /b %RC%
