# ========================================================
#    AUTOGESTAO SERVICOS - INICIALIZADOR LOCAL (PowerShell)
#    Banco de Dados: SQLite3 (data\autogestao.db)
# ========================================================

Write-Host "========================================================" -ForegroundColor Cyan
Write-Host "    AUTOGESTAO SERVICOS - SISTEMA AUTONOMO LOCAL       " -ForegroundColor Yellow
Write-Host "    Banco de Dados: SQLite3 (data\autogestao.db)       " -ForegroundColor Green
Write-Host "========================================================" -ForegroundColor Cyan
Write-Host ""

# 1. Verifica Node.js
if (-not (Get-Command node -ErrorAction SilentlyContinue)) {
    Write-Host "[ERRO] Node.js nao foi encontrado no seu computador!" -ForegroundColor Red
    Write-Host "Instale o Node.js v18 ou superior em: https://nodejs.org" -ForegroundColor White
    Read-Host "Pressione Enter para sair..."
    exit 1
}

# 2. Verifica Python
$hasPython = $false
if (Get-Command python -ErrorAction SilentlyContinue) {
    $hasPython = $true
} elseif (Get-Command python3 -ErrorAction SilentlyContinue) {
    $hasPython = $true
}

if (-not $hasPython) {
    Write-Host "[AVISO] Python nao detectado no PATH do Windows." -ForegroundColor Yellow
    Write-Host "O sistema iniciara com o backend Node.js integrado." -ForegroundColor White
    Write-Host ""
}

# 3. Garante pasta de dados
if (-not (Test-Path "data")) {
    New-Item -ItemType Directory -Path "data" | Out-Null
}

# 4. Instala dependencias se necessario
if (-not (Test-Path "node_modules")) {
    Write-Host "[INFO] Primeira execucao: instalando dependencias (aguarde)..." -ForegroundColor Yellow
    npm install
    if ($LASTEXITCODE -ne 0) {
        Write-Host "[ERRO] Falha ao instalar dependencias com o npm." -ForegroundColor Red
        Read-Host "Pressione Enter para sair..."
        exit 1
    }
}

# 5. Inicializa banco de dados inicial se necessario
if (-not (Test-Path "data\autogestao.db")) {
    if ($hasPython) {
        Write-Host "[INFO] Inicializando banco de dados SQLite3..." -ForegroundColor Yellow
        python python\seed.py 2>$null
    }
}

Write-Host ""
Write-Host "========================================================" -ForegroundColor Green
Write-Host "[SUCESSO] Servidor local iniciando em:" -ForegroundColor Green
Write-Host "          http://localhost:3000" -ForegroundColor White
Write-Host "========================================================" -ForegroundColor Green
Write-Host "Pressione Ctrl + C nesta janela para encerrar o servidor." -ForegroundColor Gray
Write-Host ""

# Abre navegador padrao
Start-Job -ScriptBlock {
    Start-Sleep -Seconds 3
    Start-Process "http://localhost:3000"
} | Out-Null

# Inicia o servidor
npm run dev
