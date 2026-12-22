#!/usr/bin/env bash
# ============================================================
# AutoGestão SaaS — Nginx (proxy) + Certbot (HTTPS)
#
# Uso:
#   bash scripts/setup-nginx-ssl.sh seudominio.com.br
#   bash scripts/setup-nginx-ssl.sh seudominio.com.br admin@email.com
#
# Pré-requisitos:
#   - App rodando em 127.0.0.1:3000 (docker compose up -d)
#   - Domínio com DNS A apontando para o IP público da EC2
#   - Security Group liberando 80 e 443
# ============================================================
set -euo pipefail

DOMAIN="${1:-}"
EMAIL="${2:-}"
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
NGINX_SRC="$ROOT/deploy/nginx/autogestao.conf"

if [[ -z "$DOMAIN" ]]; then
  echo "Uso: bash scripts/setup-nginx-ssl.sh <dominio> [email-para-letsencrypt]"
  echo "Ex.:  bash scripts/setup-nginx-ssl.sh app.autogestao.com.br admin@empresa.com.br"
  exit 1
fi

if [[ -z "$EMAIL" ]]; then
  EMAIL="admin@${DOMAIN}"
fi

echo "==> Domínio: $DOMAIN"
echo "==> E-mail Let's Encrypt: $EMAIL"
echo "==> Repo: $ROOT"

# ---------- Detectar OS ----------
OS_ID="unknown"
if [[ -f /etc/os-release ]]; then
  # shellcheck disable=SC1091
  . /etc/os-release
  OS_ID="${ID:-unknown}"
fi
echo "==> Sistema: $OS_ID"

# ---------- Instalar Nginx ----------
if ! command -v nginx >/dev/null 2>&1; then
  echo "==> Instalando Nginx..."
  case "$OS_ID" in
    amzn|amazon)
      sudo dnf install -y nginx
      ;;
    ubuntu|debian)
      sudo apt-get update -y
      sudo apt-get install -y nginx
      ;;
    *)
      echo "ERRO: SO não suportado automaticamente ($OS_ID). Instale nginx manualmente."
      exit 1
      ;;
  esac
fi

sudo systemctl enable nginx
sudo systemctl start nginx

# ---------- Instalar Certbot ----------
if ! command -v certbot >/dev/null 2>&1; then
  echo "==> Instalando Certbot..."
  case "$OS_ID" in
    amzn|amazon)
      # Amazon Linux 2023: certbot via dnf (epel ou pacote nativo conforme AMI)
      if sudo dnf install -y certbot python3-certbot-nginx 2>/dev/null; then
        :
      else
        # Fallback: pipx/pip
        sudo dnf install -y python3-pip augeas-libs
        sudo python3 -m pip install --upgrade pip
        sudo python3 -m pip install certbot certbot-nginx
        # Garante certbot no PATH
        if [[ ! -x /usr/local/bin/certbot ]] && [[ -x /usr/bin/certbot ]]; then
          :
        elif command -v certbot >/dev/null 2>&1; then
          :
        else
          echo "ERRO: não foi possível instalar certbot no Amazon Linux."
          echo "Tente: sudo dnf install -y certbot python3-certbot-nginx"
          exit 1
        fi
      fi
      ;;
    ubuntu|debian)
      sudo apt-get update -y
      sudo apt-get install -y certbot python3-certbot-nginx
      ;;
    *)
      echo "ERRO: instale certbot + plugin nginx manualmente."
      exit 1
      ;;
  esac
fi

# ---------- Diretório ACME ----------
sudo mkdir -p /var/www/certbot
sudo chown -R nginx:nginx /var/www/certbot 2>/dev/null || sudo chown -R www-data:www-data /var/www/certbot 2>/dev/null || true

# ---------- Descobrir caminho de conf do Nginx ----------
NGINX_CONF_DIR=""
if [[ -d /etc/nginx/conf.d ]]; then
  NGINX_CONF_DIR="/etc/nginx/conf.d"
  NGINX_CONF="$NGINX_CONF_DIR/autogestao.conf"
elif [[ -d /etc/nginx/sites-available ]]; then
  NGINX_CONF_DIR="/etc/nginx/sites-available"
  NGINX_CONF="$NGINX_CONF_DIR/autogestao"
else
  echo "ERRO: não encontrei conf.d nem sites-available do Nginx."
  exit 1
fi

echo "==> Config Nginx: $NGINX_CONF"

# ---------- Aplicar template HTTP ----------
if [[ ! -f "$NGINX_SRC" ]]; then
  echo "ERRO: template não encontrado: $NGINX_SRC"
  exit 1
fi

TMP_CONF="$(mktemp)"
sed "s/DOMAIN_PLACEHOLDER/${DOMAIN}/g" "$NGINX_SRC" > "$TMP_CONF"
sudo cp "$TMP_CONF" "$NGINX_CONF"
rm -f "$TMP_CONF"

# Ubuntu: habilitar site
if [[ -d /etc/nginx/sites-enabled ]]; then
  sudo ln -sfn "$NGINX_CONF" /etc/nginx/sites-enabled/autogestao
  # Desabilita default se existir (evita conflito)
  if [[ -L /etc/nginx/sites-enabled/default ]]; then
    sudo rm -f /etc/nginx/sites-enabled/default
  fi
fi

echo "==> Testando Nginx (HTTP)..."
sudo nginx -t
sudo systemctl reload nginx

# ---------- Health do backend ----------
echo "==> Verificando backend em 127.0.0.1:3000..."
if ! curl -sf http://127.0.0.1:3000/api/health >/dev/null 2>&1; then
  echo "AVISO: /api/health não respondeu. Suba a app antes do SSL:"
  echo "  cd $ROOT && docker compose up -d --build"
  echo "Continuando mesmo assim (Certbot só precisa da porta 80)..."
fi

# ---------- Certbot (HTTPS) ----------
echo "==> Emitindo certificado Let's Encrypt para $DOMAIN..."
sudo certbot --nginx \
  -d "$DOMAIN" \
  --non-interactive \
  --agree-tos \
  --email "$EMAIL" \
  --redirect \
  --keep-until-expiring

echo "==> Testando Nginx (pós-Certbot)..."
sudo nginx -t
sudo systemctl reload nginx

# ---------- Renovação automática ----------
echo "==> Configurando renovação automática..."
if systemctl list-unit-files | grep -q certbot.timer; then
  sudo systemctl enable --now certbot.timer
elif systemctl list-unit-files | grep -q certbot-renew.timer; then
  sudo systemctl enable --now certbot-renew.timer
else
  # Cron diário de fallback
  CRON_LINE="0 3 * * * root certbot renew --quiet --deploy-hook 'systemctl reload nginx'"
  if [[ -d /etc/cron.d ]]; then
    echo "$CRON_LINE" | sudo tee /etc/cron.d/autogestao-certbot-renew >/dev/null
  else
    (sudo crontab -l 2>/dev/null | grep -v certbot; echo "0 3 * * * certbot renew --quiet --deploy-hook 'systemctl reload nginx'") | sudo crontab -
  fi
fi

# ---------- Atualizar FRONTEND_URL no .env ----------
ENV_FILE="$ROOT/.env"
if [[ -f "$ENV_FILE" ]]; then
  echo "==> Atualizando FRONTEND_URL no .env → https://$DOMAIN"
  if grep -q '^FRONTEND_URL=' "$ENV_FILE"; then
    sudo sed -i "s|^FRONTEND_URL=.*|FRONTEND_URL=https://${DOMAIN}|" "$ENV_FILE" \
      || sed -i "s|^FRONTEND_URL=.*|FRONTEND_URL=https://${DOMAIN}|" "$ENV_FILE"
  else
    echo "FRONTEND_URL=https://${DOMAIN}" >> "$ENV_FILE"
  fi
  if command -v docker >/dev/null 2>&1 && [[ -f "$ROOT/docker-compose.yml" ]]; then
    echo "==> Reiniciando containers para aplicar FRONTEND_URL..."
    (cd "$ROOT" && docker compose up -d)
  fi
else
  echo "AVISO: $ENV_FILE não encontrado. Defina manualmente:"
  echo "  FRONTEND_URL=https://${DOMAIN}"
fi

echo ""
echo "============================================================"
echo " OK — HTTPS ativo"
echo " URL: https://${DOMAIN}"
echo " Proxy: Nginx → 127.0.0.1:3000"
echo " Renovação: certbot renew (timer/cron)"
echo "============================================================"
echo "Teste:"
echo "  curl -I https://${DOMAIN}/api/health"
echo ""
