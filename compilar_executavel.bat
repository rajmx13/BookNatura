@echo off
chcp 65001 >nul
title Compilar Executavel Windows (.exe) - Catalogador Inteligente
cd /d "%~dp0"

echo ======================================================================
echo    CATALOGADOR INTELIGENTE DE PRODUTOS - GERADOR DE EXECUTAVEL .EXE
echo ======================================================================
echo.

:: 1. Verificar Python
if exist "venv\Scripts\python.exe" (
    set "PYTHON_EXE=%~dp0venv\Scripts\python.exe"
) else (
    set "PYTHON_EXE=python"
)

:: 2. Verificar Node.js
where npm >nul 2>nul
if %errorlevel% neq 0 (
    echo [ERRO] Node.js / NPM nao encontrado no PATH do sistema.
    pause
    exit /b 1
)

echo [*] ETAPA 1/3: Compilando Frontend React/Vite...
call npm --prefix frontend run build
if %errorlevel% neq 0 (
    echo [ERRO] Falha na compilacao do Frontend.
    pause
    exit /b 1
)
echo [OK] Frontend compilado em: frontend\dist
echo.

echo [*] ETAPA 2/3: Compilando Backend Python/FastAPI com PyInstaller...
"%PYTHON_EXE%" scripts\build_backend.py
if %errorlevel% neq 0 (
    echo [ERRO] Falha na compilacao do Backend com PyInstaller.
    pause
    exit /b 1
)
echo [OK] Backend compilado em: dist-backend\catalogador-api
echo.

echo [*] ETAPA 3/3: Empacotando aplicacao com Electron Builder (NSIS .exe)...
echo [*] Gerando instalador com Icone na Area de Trabalho e System Tray...
call npm run dist
if %errorlevel% neq 0 (
    echo [ERRO] Falha no empacotamento com electron-builder.
    pause
    exit /b 1
)

echo.
echo ======================================================================
echo   [SUCESSO] EXECUTAVEL GERADO COM SUCESSO!
echo ======================================================================
echo   Pasta de saida: dist-electron\
echo   Instalador:     Catalogador-Inteligente-Instalador-2.2.0.exe
echo.
echo   Caracteristicas do pacote gerado:
echo   - Executavel unico de instalacao (.exe)
echo   - Cria icone oficial na Area de Trabalho (Desktop)
echo   - Cria atalho no Menu Iniciar do Windows
echo   - Executa com icone na Bandeja do Sistema (System Tray)
echo   - Minimiza para o Tray ao clicar no [X]
echo   - Preserva banco de dados SQLite e historico de produtos
echo ======================================================================
echo.

if exist "dist-electron" (
    explorer.exe "dist-electron"
)

echo Pressione qualquer tecla para finalizar.
pause >nul
