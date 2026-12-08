@echo off
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
 echo ERRO: Node.js nao encontrado. Abra o terminal no VS Code e instale/ative o Node.js.
 pause
 exit /b 1
)
node INSTALAR_MODAIS_FRONTEND.js
if errorlevel 1 (
 echo.
 echo A instalacao nao foi concluida. Consulte a mensagem acima.
)
pause
