#!/usr/bin/env bash
# =======================================================
#    AUTOGESTÃO SERVIÇOS - INICIALIZADOR LOCAL (Linux/Mac)
#  Banco de Dados: SQLite3 (data/autogestao.db)
# =======================================================

set -e

echo "======================================================="
echo "    AUTOGESTÃO SERVIÇOS - SISTEMA AUTÔNOMO LOCAL"
echo "  Banco de Dados: SQLite3 (data/autogestao.db)"
echo "======================================================="
echo ""

# 1. Verifica Node.js
if ! command -v node &> /dev/null; then
    echo "❌ [ERRO] Node.js não foi encontrado!"
    echo "Instale o Node.js v18 ou superior em: https://nodejs.org"
    exit 1
fi

# 2. Verifica Python
if command -v python3 &> /dev/null; then
    PYTHON_CMD="python3"
elif command -v python &> /dev/null; then
    PYTHON_CMD="python"
else
    echo "⚠️  [AVISO] Python 3 não encontrado. Instale Python 3.10+ para suporte total a DB-API 2.0."
    PYTHON_CMD=""
fi

# 3. Garante pasta de dados
mkdir -p data

# 4. Instala dependências se necessário
if [ ! -d "node_modules" ]; then
    echo "📦 [INFO] Primeira execução detectada. Instalando dependências npm..."
    npm install
fi

# 5. Inicializa o banco de dados se não existir
if [ ! -f "data/autogestao.db" ] && [ -n "$PYTHON_CMD" ]; then
    echo "🗄️  [INFO] Inicializando banco de dados SQLite3..."
    $PYTHON_CMD python/seed.py || true
fi

echo ""
echo "🚀 [SUCESSO] Iniciando o servidor em http://localhost:3000 ..."
echo "Pressione Ctrl + C para encerrar o sistema."
echo ""

# Tenta abrir o navegador automaticamente
if command -v xdg-open &> /dev/null; then
    (sleep 2 && xdg-open "http://localhost:3000") &
elif command -v open &> /dev/null; then
    (sleep 2 && open "http://localhost:3000") &
fi

npm run dev
