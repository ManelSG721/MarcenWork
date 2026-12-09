@echo off
setlocal
cd /d "%~dp0"
powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0INICIAR_MARCENWORK.ps1"
if errorlevel 1 (
    echo.
    echo A inicializacao nao foi concluida. Consulte a mensagem acima.
) else (
    echo.
    echo Inicializacao concluida. Os servidores permanecem em execucao.
)
echo Pressione qualquer tecla para fechar esta janela.
pause >nul
endlocal
