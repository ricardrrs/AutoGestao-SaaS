#!/usr/bin/env bash
# ============================================================
# AutoGestão SaaS — deploy / update em EC2 Linux
# Uso: bash scripts/deploy-aws.sh
# ============================================================
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"

echo "==> Diretório: $ROOT"

if ! command -v docker >/dev/null 2>&1; then
  echo "ERRO: Docker não encontrado. Instale Docker e tente de novo."
  exit 1
fi

if ! docker compose version >/dev/null 2>&1; then
  echo "ERRO: Docker Compose plugin não encontrado."
  exit 1
fi

if [[ ! -f .env ]]; then
  echo "==> Criando .env a partir de .env.example"
  cp .env.example .env
  echo "AVISO: Edite o .env (FRONTEND_URL, senhas, Stripe) antes de uso em produção."
fi

if [[ -d .git ]]; then
  echo "==> Atualizando código (git pull)"
  git pull --ff-only origin main || git pull --ff-only || true
fi

echo "==> Build e restart dos containers"
docker compose up -d --build

echo "==> Aguardando health..."
for i in $(seq 1 30); do
  if curl -sf http://127.0.0.1:3000/api/health >/dev/null 2>&1; then
    echo "OK — API saudável em http://127.0.0.1:3000"
    docker compose ps
    exit 0
  fi
  sleep 2
done

echo "AVISO: healthcheck ainda não respondeu. Veja os logs:"
docker compose logs --tail=80
exit 1
