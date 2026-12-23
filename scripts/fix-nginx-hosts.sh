#!/bin/bash
# Corrige Nginx: hrapp.com.br = portal | gestao.hrapp.com.br = AutoGestão
# Uso: sudo bash scripts/fix-nginx-hosts.sh
set -euo pipefail

echo "========== Diagnóstico =========="
ls -la /etc/nginx/conf.d/ 2>/dev/null || true
ls -la /etc/nginx/sites-enabled/ 2>/dev/null || true
grep -R "server_name\|listen " /etc/nginx/conf.d/ /etc/nginx/sites-enabled/ 2>/dev/null || true
ls -la /var/www/hrapp-portal/ 2>/dev/null || echo "AVISO: portal ausente em /var/www/hrapp-portal"
ls /etc/letsencrypt/live/ 2>/dev/null || true
echo "================================="

UPSTREAM='upstream autogestao_backend {
    server 127.0.0.1:3000;
    keepalive 8;
}
'

HAS_PORTAL_CERT=0
[[ -f /etc/letsencrypt/live/hrapp.com.br/fullchain.pem ]] && HAS_PORTAL_CERT=1

if [[ $HAS_PORTAL_CERT -eq 1 && ! -f /etc/letsencrypt/options-ssl-nginx.conf ]]; then
  cat > /etc/letsencrypt/options-ssl-nginx.conf <<'EOF'
ssl_session_cache shared:le_nginx_SSL:10m;
ssl_session_timeout 1440m;
ssl_session_tickets off;
ssl_protocols TLSv1.2 TLSv1.3;
ssl_prefer_server_ciphers off;
EOF
fi

if [[ $HAS_PORTAL_CERT -eq 1 && ! -f /etc/letsencrypt/ssl-dhparams.pem ]]; then
  openssl dhparam -out /etc/letsencrypt/ssl-dhparams.pem 2048
fi

mkdir -p /var/www/certbot

if [[ $HAS_PORTAL_CERT -eq 1 ]]; then
  PORTAL_CONF='
server {
    listen 80 default_server;
    listen [::]:80 default_server;
    server_name hrapp.com.br www.hrapp.com.br;
    location /.well-known/acme-challenge/ { root /var/www/certbot; }
    location / { return 301 https://$host$request_uri; }
}
server {
    listen 443 ssl default_server;
    listen [::]:443 ssl default_server;
    http2 on;
    server_name hrapp.com.br www.hrapp.com.br;
    ssl_certificate     /etc/letsencrypt/live/hrapp.com.br/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/hrapp.com.br/privkey.pem;
    include             /etc/letsencrypt/options-ssl-nginx.conf;
    ssl_dhparam         /etc/letsencrypt/ssl-dhparams.pem;
    root /var/www/hrapp-portal;
    index index.html;
    location ~* \.(css|js|png|jpg|jpeg|gif|ico|svg|woff2?)$ {
        expires 7d; add_header Cache-Control "public, immutable"; try_files $uri =404;
    }
    location / { try_files $uri $uri/ /index.html; }
}
'
else
  PORTAL_CONF='
server {
    listen 80 default_server;
    listen [::]:80 default_server;
    server_name hrapp.com.br www.hrapp.com.br;
    location /.well-known/acme-challenge/ { root /var/www/certbot; }
    root /var/www/hrapp-portal;
    index index.html;
    location / { try_files $uri $uri/ /index.html; }
}
'
fi

HAS_GESTAO_CERT=0
[[ -f /etc/letsencrypt/live/gestao.hrapp.com.br/fullchain.pem ]] && HAS_GESTAO_CERT=1

if [[ $HAS_GESTAO_CERT -eq 1 ]]; then
  GESTAO_CONF="$UPSTREAM"'
server {
    listen 80; listen [::]:80;
    server_name gestao.hrapp.com.br;
    location /.well-known/acme-challenge/ { root /var/www/certbot; }
    location / { return 301 https://$host$request_uri; }
}
server {
    listen 443 ssl; listen [::]:443 ssl;
    http2 on;
    server_name gestao.hrapp.com.br;
    ssl_certificate     /etc/letsencrypt/live/gestao.hrapp.com.br/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/gestao.hrapp.com.br/privkey.pem;
    include             /etc/letsencrypt/options-ssl-nginx.conf;
    ssl_dhparam         /etc/letsencrypt/ssl-dhparams.pem;
    client_max_body_size 50M;
    location / {
        proxy_pass http://autogestao_backend;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_set_header Connection "";
        proxy_read_timeout 120s;
    }
}
'
else
  GESTAO_CONF="$UPSTREAM"'
server {
    listen 80; listen [::]:80;
    server_name gestao.hrapp.com.br;
    location /.well-known/acme-challenge/ { root /var/www/certbot; }
    client_max_body_size 50M;
    location / {
        proxy_pass http://autogestao_backend;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_set_header Connection "";
        proxy_read_timeout 120s;
    }
}
'
fi

rm -f /etc/nginx/conf.d/autogestao.conf /etc/nginx/conf.d/hrapp-portal.conf /etc/nginx/conf.d/default.conf \
      /etc/nginx/sites-enabled/default /etc/nginx/sites-enabled/autogestao /etc/nginx/sites-enabled/hrapp-portal 2>/dev/null || true

if [[ -d /etc/nginx/sites-available ]]; then
  printf '%s\n' "$PORTAL_CONF" > /etc/nginx/sites-available/hrapp-portal
  printf '%s\n' "$GESTAO_CONF"  > /etc/nginx/sites-available/autogestao
  ln -sfn /etc/nginx/sites-available/hrapp-portal /etc/nginx/sites-enabled/hrapp-portal
  ln -sfn /etc/nginx/sites-available/autogestao  /etc/nginx/sites-enabled/autogestao
  rm -f /etc/nginx/conf.d/00-hrapp-portal.conf /etc/nginx/conf.d/10-autogestao.conf 2>/dev/null || true
elif [[ -d /etc/nginx/conf.d ]]; then
  printf '%s\n' "$PORTAL_CONF" > /etc/nginx/conf.d/00-hrapp-portal.conf
  printf '%s\n' "$GESTAO_CONF"  > /etc/nginx/conf.d/10-autogestao.conf
fi

nginx -t
systemctl reload nginx || systemctl restart nginx

echo "-- Portal --"
curl -sI -H 'Host: hrapp.com.br' http://127.0.0.1/ | head -6
curl -s  -H 'Host: hrapp.com.br' http://127.0.0.1/ | head -3
echo "-- Gestao --"
curl -sI -H 'Host: gestao.hrapp.com.br' http://127.0.0.1/ | head -6
[[ $HAS_PORTAL_CERT -eq 1 ]] && curl -skI --resolve hrapp.com.br:443:127.0.0.1 https://hrapp.com.br/ | head -6
echo "OK"
