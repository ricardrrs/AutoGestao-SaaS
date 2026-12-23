#!/bin/bash
# ============================================================
# Repara App.tsx (PLACEHOLDER) e faz build Docker
# Uso na EC2:
#   cd /caminho/AutoGestao-SaaS
#   sudo bash scripts/fix-and-build.sh
# ============================================================
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"

echo "==> Diretório: $ROOT"
echo "==> Atualizando código..."
git pull --ff-only origin main || git pull origin main || true

echo "==> Reparando src/App.tsx..."
bash scripts/fix-app-backup.sh

# Garante backupHandlers
if [[ ! -f src/backupHandlers.ts ]]; then
  echo "==> Baixando backupHandlers.ts..."
  curl -sL "https://raw.githubusercontent.com/ricardrrs/AutoGestao-SaaS/main/src/backupHandlers.ts" -o src/backupHandlers.ts
fi

echo "==> Conteúdo de App.tsx (primeiras linhas):"
head -5 src/App.tsx

if grep -q 'PLACEHOLDER' src/App.tsx 2>/dev/null; then
  echo "ERRO: App.tsx ainda contém PLACEHOLDER"
  exit 1
fi

if ! grep -q 'export default function App' src/App.tsx; then
  echo "ERRO: App.tsx inválido após reparo"
  exit 1
fi

echo "==> Build e restart Docker..."
docker compose up -d --build

echo "==> Healthcheck..."
for i in $(seq 1 40); do
  if curl -sf http://127.0.0.1:3000/api/health >/dev/null 2>&1; then
    echo "OK — app no ar"
    docker compose ps
    exit 0
  fi
  sleep 3
done
echo "AVISO: health ainda não respondeu. Logs:"
docker compose logs --tail=50
exit 1
