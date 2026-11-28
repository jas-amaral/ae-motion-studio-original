@echo off
cd /d "%~dp0"
if not exist "node_modules" (
  echo Instalando dependencias pela primeira vez...
  call npm install
  call npx playwright install chromium
)
echo Iniciando AE Motion Studio em http://localhost:3000 ...
start http://localhost:3000
call npm start
pause
