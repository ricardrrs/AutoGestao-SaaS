#!/bin/bash
# Instala a landpage HRApp no Nginx (porta 80)
# Uso: sudo bash scripts/deploy-portal.sh
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
PORTAL_SRC="$ROOT/deploy/portal"
NGINX_SRC="$ROOT/deploy/nginx/portal.conf"
WWW_DIR="/var/www/hrapp-portal"
NGINX_AVAIL="/etc/nginx/sites-available/hrapp-portal"
NGINX_ENABLED="/etc/nginx/sites-enabled/hrapp-portal"
NGINX_CONF_D="/etc/nginx/conf.d/hrapp-portal.conf"

echo "==> Fonte do portal: $PORTAL_SRC"

if [[ ! -f "$PORTAL_SRC/index.html" ]]; then
  echo "ERRO: $PORTAL_SRC/index.html não encontrado."
  exit 1
fi

echo "==> Publicando arquivos em $WWW_DIR"
mkdir -p "$WWW_DIR" /var/www/certbot
cp -a "$PORTAL_SRC/." "$WWW_DIR/"
chown -R root:root "$WWW_DIR"
find "$WWW_DIR" -type d -exec chmod 755 {} \;
find "$WWW_DIR" -type f -exec chmod 644 {} \;

echo "==> Configurando Nginx"
if [[ -d /etc/nginx/sites-available ]]; then
  cp "$NGINX_SRC" "$NGINX_AVAIL"
  ln -sfn "$NGINX_AVAIL" "$NGINX_ENABLED"
  rm -f "$NGINX_CONF_D"
elif [[ -d /etc/nginx/conf.d ]]; then
  cp "$NGINX_SRC" "$NGINX_CONF_D"
else
  echo "ERRO: não achei sites-available nem conf.d do Nginx."
  exit 1
fi

if [[ -L /etc/nginx/sites-enabled/default ]]; then
  rm -f /etc/nginx/sites-enabled/default
fi

echo "==> Testando Nginx"
nginx -t

echo "==> Reload Nginx"
systemctl reload nginx || systemctl restart nginx

echo ""
echo "OK — Portal publicado."
echo "  Arquivos: $WWW_DIR"
echo "  Domínios: http://hrapp.com.br  e  http://www.hrapp.com.br"
echo ""
echo "DNS: aponte A de hrapp.com.br e www.hrapp.com.br para o IP público desta instância."
echo "HTTPS (depois do DNS):"
echo "  sudo certbot --nginx -d hrapp.com.br -d www.hrapp.com.br --non-interactive --agree-tos -m admin@hrapp.com.br --redirect"
echo ""
echo "Teste local:"
echo "  curl -sI -H 'Host: hrapp.com.br' http://127.0.0.1/ | head -5"
