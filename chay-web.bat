@echo off
setlocal
cd /d "%~dp0"
where node >nul 2>&1
if errorlevel 1 (
  echo Chua co Node.js. Tai ban LTS tai https://nodejs.org roi mo lai file nay.
  goto end
)
if exist ".da-cai" goto run
if exist "data\da-cai.txt" goto run
echo Dang cai dat lan dau, vui long doi...
call npm run setup
if errorlevel 1 goto failed
:run
echo Mo http://127.0.0.1:3000 trong trinh duyet. Dong cua so nay de tat web.
start "" /b cmd /c "ping -n 5 127.0.0.1 >nul & start http://127.0.0.1:3000"
call npm start
:failed
echo.
echo Web da dung. Neu co loi, hay chup man hinh cua so nay.
:end
pause
