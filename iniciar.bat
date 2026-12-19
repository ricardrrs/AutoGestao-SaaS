@echo off
setlocal EnableDelayedExpansion
title AutoGestao Servicos - Servidor Local

echo ========================================================
echo    AUTOGESTAO SERVICOS - SISTEMA AUTONOMO LOCAL
echo    Banco de Dados: SQLite3 (data\autogestao.db)
echo ========================================================
echo.

:: 1. Verifica se o Node.js esta instalado
where node >nul 2>nul
if %errorlevel% neq 0 (
    echo [ERRO] Node.js nao foi encontrado no seu computador!
    echo Por favor, instale o Node.js (versao 18 ou superior):
    echo https://nodejs.org
    echo.
    echo Pressione qualquer tecla para sair...
    pause >nul
    exit /b 1
)

:: 2. Verifica se o Python esta instalado
where python >nul 2>nul
if %errorlevel% neq 0 (
    where python3 >nul 2>nul
    if %errorlevel% neq 0 (
        echo [AVISO] Python nao detectado no PATH do Windows.
        echo O sistema iniciara com o backend Node.js integrado.
        echo.
    )
)

:: 3. Garante pasta de dados local
if not exist "data" (
    mkdir data
)

:: 4. Instala dependencias se a pasta node_modules nao existir
if not exist "node_modules" (
    echo [INFO] Primeira execucao: instalando dependencias (aguarde)...
    call npm install
    if %errorlevel% neq 0 (
        echo [ERRO] Falha ao instalar dependencias com o npm.
        pause
        exit /b 1
    )
)

:: 5. Inicializa o banco de dados se necessario
if not exist "data\autogestao.db" (
    echo [INFO] Inicializando banco de dados local SQLite3...
    where python >nul 2>nul
    if %errorlevel% equ 0 (
        python python\seed.py >nul 2>nul
    )
)

echo.
echo ========================================================
echo [SUCESSO] Servidor local iniciando em:
echo           http://localhost:3000
echo ========================================================
echo Pressione Ctrl + C nesta janela para encerrar o servidor.
echo.

:: Abre o navegador padrao apos 3 segundos
start /b cmd /c "timeout /t 3 /nobreak >nul && start http://localhost:3000"

:: Inicia o servidor local
call npm run dev

pause
