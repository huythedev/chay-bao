@echo off
chcp 65001 >nul
title Chay Bao server - DUNG DONG CUA SO NAY
cd /d "%~dp0"
:loop
node server.mjs
echo.
echo Server vua tat (ma loi %errorlevel%). Tu mo lai sau 3 giay... (dong cua so nay de tat han)
timeout /t 3 /nobreak >nul
goto loop
