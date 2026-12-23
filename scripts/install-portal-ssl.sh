#!/bin/bash
# Instala o certificado já emitido no Nginx do portal HRApp
# Uso: sudo bash scripts/install-portal-ssl.sh
set -euo pipefail

CERT_DIR="/etc/letsencrypt/live/hrapp.com.br"
WWW_DIR="/var/www/hrapp-portal"

if [[ ! -f "$CERT_DIR/fullchain.pem" ]]; then
  echo "ERRO: certificado não encontrado em $CERT_DIR"
  exit 1
fi

if [[ ! -f /etc/letsencrypt/options-ssl-nginx.conf ]]; then
  cat > /etc/letsencrypt/options-ssl-nginx.conf <<'EOF'
ssl_session_cache shared:le_nginx_SSL:10m;
ssl_session_timeout 1440m;
ssl_session_tickets off;
ssl_protocols TLSv1.2 TLSv1.3;
ssl_prefer_server_ciphers off;
ssl_ciphers "ECDHE-ECDSA-AES128-GCM-SHA256:ECDHE-RSA-AES128-GCM-SHA256:ECDHE-ECDSA-AES256-GCM-SHA384:ECDHE-RSA-AES256-GCM-SHA384:ECDHE-ECDSA-CHACHA20-POLY1305:ECDHE-RSA-CHACHA20-POLY1305:DHE-RSA-AES128-GCM-SHA256:DHE-RSA-AES256-GCM-SHA384";
EOF
fi

if [[ ! -f /etc/letsencrypt/ssl-dhparams.pem ]]; then
  echo "==> Gerando ssl-dhparams.pem..."
  openssl dhparam -out /etc/letsencrypt/ssl-dhparams.pem 2048
fi

CONF='# HRApp Portal HTTPS
server {
    listen 80;
    listen [::]:80;
    server_name hrapp.com.br www.hrapp.com.br;

    location /.well-known/acme-challenge/ {
        root /var/www/certbot;
    }

    location / {
        return 301 https://$host$request_uri;
    }
}

server {
    listen 443 ssl;
    listen [::]:443 ssl;
    http2 on;
    server_name hrapp.com.br www.hrapp.com.br;

    ssl_certificate     /etc/letsencrypt/live/hrapp.com.br/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/hrapp.com.br/privkey.pem;
    include             /etc/letsencrypt/options-ssl-nginx.conf;
    ssl_dhparam         /etc/letsencrypt/ssl-dhparams.pem;

    root /var/www/hrapp-portal;
    index index.html;

    gzip on;
    gzip_types text/plain text/css application/javascript application/json image/svg+xml;
    gzip_min_length 256;

    location ~* \.(css|js|png|jpg|jpeg|gif|ico|svg|woff2?)$ {
        expires 7d;
        add_header Cache-Control "public, immutable";
        try_files $uri =404;
    }

    location / {
        try_files $uri $uri/ /index.html;
    }

    add_header X-Content-Type-Options nosniff always;
    add_header X-Frame-Options SAMEORIGIN always;
    add_header Referrer-Policy strict-origin-when-cross-origin always;
    add_header Strict-Transport-Security "max-age=31536000; includeSubDomains" always;
}
'

if [[ -d /etc/nginx/sites-available ]]; then
  printf '%s\n' "$CONF" > /etc/nginx/sites-available/hrapp-portal
  ln -sfn /etc/nginx/sites-available/hrapp-portal /etc/nginx/sites-enabled/hrapp-portal
  rm -f /etc/nginx/conf.d/hrapp-portal.conf
elif [[ -d /etc/nginx/conf.d ]]; then
  printf '%s\n' "$CONF" > /etc/nginx/conf.d/hrapp-portal.conf
else
  echo "ERRO: path Nginx não encontrado"
  exit 1
fi

echo "==> nginx -t"
nginx -t
systemctl reload nginx || systemctl restart nginx

echo "OK — https://hrapp.com.br"
curl -sI https://127.0.0.1 -H 'Host: hrapp.com.br' --resolve hrapp.com.br:443:127.0.0.1 2>/dev/null | head -5 || true
