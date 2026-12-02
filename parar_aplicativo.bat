@echo off
chcp 65001 >nul
title Catalogador - Encerrar Servicos
cd /d "%~dp0"

echo ===================================================
echo     ENCERRANDO CATALOGADOR INTELIGENTE
echo ===================================================
echo.

:: 1. Encerrar janelas do Backend e Frontend
echo [*] Encerrando janelas dos servidores...
taskkill /FI "WINDOWTITLE eq Catalogador - Backend*" /F /T >nul 2>&1
taskkill /FI "WINDOWTITLE eq Catalogador - Frontend*" /F /T >nul 2>&1

:: 2. Encerrar processos nas portas 8000 e 5173
echo [*] Liberando portas 8000 e 5173...
for /f "tokens=5" %%a in ('netstat -aon ^| findstr ":5173" ^| findstr "LISTENING"') do (
    taskkill /F /PID %%a >nul 2>&1
)
taskkill /F /IM node.exe /T >nul 2>&1
for /f "tokens=5" %%a in ('netstat -aon ^| findstr ":8000" ^| findstr "LISTENING"') do (
    taskkill /F /PID %%a >nul 2>&1
)

:: 3. Encerrar janela principal do inicializador se estiver aberta
echo [*] Fechando terminal do inicializador...
taskkill /FI "WINDOWTITLE eq Catalogador Inteligente de Produtos - Iniciar*" /F /T >nul 2>&1
taskkill /FI "WINDOWTITLE eq Catalogador Inteligente*" /F /T >nul 2>&1

echo.
echo [OK] Todos os servicos e terminais foram encerrados!
timeout /t 1 >nul
exit /b 0
