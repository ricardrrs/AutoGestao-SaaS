#!/bin/bash
# Atualiza SOMENTE os arquivos do portal (não mexe no Nginx)
# Uso: sudo bash scripts/update-portal.sh
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
SRC="$ROOT/deploy/portal"
WWW="/var/www/hrapp-portal"

echo "==> Fonte: $SRC"
echo "==> Destino: $WWW"

if [[ ! -f "$SRC/index.html" ]]; then
  echo "ERRO: $SRC/index.html não encontrado. Rode: git pull origin main"
  exit 1
fi

mkdir -p "$WWW/assets"
cp -a "$SRC/." "$WWW/"

if [[ ! -f "$WWW/assets/logo-hericard.jpeg" && -f "$SRC/assets/logo-hericard.jpeg.b64" ]]; then
  base64 -d "$SRC/assets/logo-hericard.jpeg.b64" > "$WWW/assets/logo-hericard.jpeg"
  echo "==> Logo restaurada do .b64"
fi

find "$WWW" -type d -exec chmod 755 {} \;
find "$WWW" -type f -exec chmod 644 {} \;

echo "==> Arquivos publicados:"
ls -la "$WWW"
ls -la "$WWW/assets" 2>/dev/null || true

echo ""
echo "Teste:"
curl -s -H 'Host: hrapp.com.br' http://127.0.0.1/ 2>/dev/null | head -6 || true
echo ""
echo "OK — abra https://hrapp.com.br (Ctrl+F5)"
