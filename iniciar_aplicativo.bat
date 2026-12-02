@echo off
chcp 65001 >nul
title Catalogador Inteligente de Produtos - Iniciar
cd /d "%~dp0"

echo ===================================================
echo     CATALOGADOR INTELIGENTE DE PRODUTOS
echo ===================================================
echo.

:: 1. Definir executavel do Python
if exist "venv\Scripts\python.exe" (
    set "PYTHON_EXE=%~dp0venv\Scripts\python.exe"
    set "UVICORN_EXE=%~dp0venv\Scripts\uvicorn.exe"
) else (
    set "PYTHON_EXE=python"
    set "UVICORN_EXE=uvicorn"
)

:: 2. Verificar banco de dados
if not exist "catalogador.db" (
    echo [*] Banco de dados nao encontrado. Inicializando banco SQLite...
    "%PYTHON_EXE%" scripts\init_db.py
    echo [OK] Banco de dados inicializado com sucesso.
    echo.
)

:: 3. Verificar dependencias do Frontend
if not exist "frontend\node_modules" (
    echo [*] Instalando dependencias do frontend...
    cd frontend
    call npm install
    cd ..
    echo [OK] Frontend configurado.
    echo.
)

:: 4. Iniciar Backend (FastAPI)
echo [*] Iniciando Backend em http://127.0.0.1:8000 ...
start "Catalogador - Backend" /min cmd /c "title Catalogador - Backend && cd /d "%~dp0" && "%PYTHON_EXE%" -m uvicorn backend.app.main:app --host 127.0.0.1 --port 8000"

:: 5. Iniciar Frontend (Vite + React)
echo [*] Iniciando Frontend em http://localhost:5173 ...
start "Catalogador - Frontend" /min cmd /c "title Catalogador - Frontend && cd /d "%~dp0frontend" && npm run dev"

:: 6. Aguardar inicializacao e abrir navegador
echo [*] Aguardando inicializacao dos servidores (4 segundos)...
timeout /t 4 /nobreak >nul

echo [OK] Abrindo aplicacao no navegador...
start http://localhost:5173

echo.
echo ===================================================
echo   Aplicacao em execucao!
echo   - Interface Web:  http://localhost:5173
echo   - Swagger API:    http://127.0.0.1:8000/docs
echo.
echo   * Para fechar, clique em [Sair] dentro do sistema.
echo   * Esta janela se fechara automaticamente ao sair.
echo ===================================================
echo.

:wait_loop
timeout /t 3 /nobreak >nul
netstat -aon | findstr ":8000" | findstr "LISTENING" >nul
if %errorlevel% equ 0 (
    goto wait_loop
)

echo [*] O sistema foi encerrado. Fechando...
timeout /t 2 /nobreak >nul
exit
