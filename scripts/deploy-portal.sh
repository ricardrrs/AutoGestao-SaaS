#!/bin/bash
# Publica o site HRapp (HeRicard) em /var/www/hrapp-portal + Nginx
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
SRC="$ROOT/deploy/portal"
WWW="/var/www/hrapp-portal"
NGINX_SRC="$ROOT/deploy/nginx/portal.conf"

if [[ ! -f "$SRC/index.html" ]]; then
  echo "ERRO: $SRC/index.html não encontrado"
  exit 1
fi

echo "==> Publicando $SRC -> $WWW"
mkdir -p "$WWW/assets" /var/www/certbot
cp -a "$SRC/." "$WWW/"
find "$WWW" -type d -exec chmod 755 {} \;
find "$WWW" -type f -exec chmod 644 {} \;
ls -la "$WWW"

echo "==> Nginx portal (HTTP; use fix-nginx-hosts / install-portal-ssl para HTTPS)"
if [[ -f "$NGINX_SRC" ]]; then
  if [[ -d /etc/nginx/sites-available ]]; then
    cp "$NGINX_SRC" /etc/nginx/sites-available/hrapp-portal
    ln -sfn /etc/nginx/sites-available/hrapp-portal /etc/nginx/sites-enabled/hrapp-portal
  elif [[ -d /etc/nginx/conf.d ]]; then
    # Não sobrescreve hrapp.conf SSL se já existir
    if [[ ! -f /etc/nginx/conf.d/hrapp.conf ]]; then
      cp "$NGINX_SRC" /etc/nginx/conf.d/hrapp-portal.conf
    fi
  fi
fi

if command -v nginx >/dev/null; then
  nginx -t && systemctl reload nginx || systemctl restart nginx || true
fi

echo "OK — teste: curl -sI -H 'Host: hrapp.com.br' http://127.0.0.1/ | head -5"
echo "      curl -s  -H 'Host: hrapp.com.br' http://127.0.0.1/ | head -5"
