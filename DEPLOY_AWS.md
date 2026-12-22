# Deploy AutoGestão SaaS — AWS EC2 (Linux)

Repositório: https://github.com/ricardrrs/AutoGestao-SaaS  
Stack: Docker (frontend Vite build + Flask/Gunicorn na porta **3000**) + **Nginx + Certbot (HTTPS)**

---

## 1. Criar a instância EC2

1. Console AWS → **EC2** → **Launch instance**
2. Sugestão:
   - **AMI:** Amazon Linux 2023 (ou Ubuntu 22.04 LTS)
   - **Tipo:** `t3.small` (mínimo) / `t3.medium` (recomendado)
   - **Storage:** 20 GB gp3
   - **Security Group** (inbound):
     | Tipo | Porta | Origem |
     |------|-------|--------|
     | SSH  | 22    | Seu IP |
     | HTTP | 80    | 0.0.0.0/0 |
     | HTTPS| 443   | 0.0.0.0/0 |
3. Crie/associe um **key pair** `.pem` e baixe o arquivo
4. Anote o **IP público** da instância

> Com Nginx, **não** é necessário abrir a porta 3000 para a internet.

---

## 2. DNS (obrigatório para HTTPS)

No provedor do domínio, crie um registro **A**:

```
app.seudominio.com.br  →  IP_PUBLICO_DA_EC2
```

Aguarde a propagação (`dig +short app.seudominio.com.br`).

---

## 3. Conectar na instância

```bash
chmod 400 sua-chave.pem
# Amazon Linux:
ssh -i sua-chave.pem ec2-user@SEU_IP_PUBLICO
# Ubuntu:
# ssh -i sua-chave.pem ubuntu@SEU_IP_PUBLICO
```

---

## 4. Instalar Docker e Git

### Amazon Linux 2023

```bash
sudo dnf update -y
sudo dnf install -y git docker
sudo systemctl enable --now docker
sudo usermod -aG docker $USER

sudo mkdir -p /usr/local/lib/docker/cli-plugins
sudo curl -SL "https://github.com/docker/compose/releases/latest/download/docker-compose-linux-x86_64" \
  -o /usr/local/lib/docker/cli-plugins/docker-compose
sudo chmod +x /usr/local/lib/docker/cli-plugins/docker-compose

exit   # reconecte o SSH (grupo docker)
```

### Ubuntu 22.04

```bash
sudo apt update && sudo apt upgrade -y
sudo apt install -y git ca-certificates curl
curl -fsSL https://get.docker.com | sudo sh
sudo usermod -aG docker $USER
exit
```

```bash
docker --version
docker compose version
```

---

## 5. Clonar, configurar e subir a app

```bash
cd ~
git clone https://github.com/ricardrrs/AutoGestao-SaaS.git
cd AutoGestao-SaaS

cp .env.example .env
nano .env
```

```env
# Temporário até o SSL (depois o script ajusta para https://)
FRONTEND_URL=http://SEU_IP_PUBLICO:3000

PORT=3000
HOST=0.0.0.0
FLASK_DEBUG=0

PLATFORM_ADMIN_EMAIL=platform@autogestao.com.br
PLATFORM_ADMIN_PASSWORD=SENHA_FORTE_AQUI

STRIPE_SECRET_KEY=
STRIPE_PUBLISHABLE_KEY=
STRIPE_WEBHOOK_SECRET=
STRIPE_PRICE_STARTER=
STRIPE_PRICE_PROFESSIONAL=
```

```bash
docker compose up -d --build
curl -s http://127.0.0.1:3000/api/health
```

---

## 6. Nginx + HTTPS (Certbot) — automático

Com o DNS já apontando para a EC2:

```bash
cd ~/AutoGestao-SaaS
bash scripts/setup-nginx-ssl.sh app.seudominio.com.br seu-email@empresa.com.br
```

O script:

1. Instala **Nginx** e **Certbot** (Amazon Linux ou Ubuntu)
2. Publica o proxy em `/etc/nginx/conf.d/autogestao.conf` (template em `deploy/nginx/autogestao.conf`)
3. Emite certificado **Let's Encrypt** e força redirect HTTP → HTTPS
4. Habilita renovação automática (`certbot.timer` ou cron)
5. Atualiza `FRONTEND_URL=https://app.seudominio.com.br` no `.env` e reinicia o container

Teste:

```bash
curl -I https://app.seudominio.com.br/api/health
```

Abra no navegador: `https://app.seudominio.com.br`

### Só proxy HTTP (sem certificado)

Se ainda não tiver domínio:

```bash
# Instale nginx e copie o template trocando DOMAIN_PLACEHOLDER pelo IP ou _
sudo dnf install -y nginx   # ou apt install nginx
sudo cp deploy/nginx/autogestao.conf /etc/nginx/conf.d/autogestao.conf
sudo sed -i 's/DOMAIN_PLACEHOLDER/_/g' /etc/nginx/conf.d/autogestao.conf
sudo nginx -t && sudo systemctl enable --now nginx && sudo systemctl reload nginx
```

---

## 7. Atualizar o sistema

```bash
cd ~/AutoGestao-SaaS
bash scripts/deploy-aws.sh
```

Ou:

```bash
git pull origin main
docker compose up -d --build
```

Nginx não precisa ser reinstalado após updates da app.

---

## 8. Comandos úteis

```bash
# App
docker compose ps
docker compose logs -f --tail=100

# Nginx
sudo nginx -t
sudo systemctl status nginx
sudo tail -f /var/log/nginx/error.log

# Certificado
sudo certbot certificates
sudo certbot renew --dry-run

# Backup SQLite (volume Docker)
docker volume ls | grep autogestao
docker run --rm -v NOME_DO_VOLUME:/data -v $(pwd):/backup alpine \
  tar czf /backup/backup-data-$(date +%Y%m%d).tar.gz -C /data .
```

---

## 9. Checklist

- [ ] Security Group: 22, 80, 443
- [ ] DNS A do domínio → IP da EC2
- [ ] Docker + Compose
- [ ] `docker compose up -d --build` e health OK
- [ ] `bash scripts/setup-nginx-ssl.sh SEU_DOMINIO EMAIL`
- [ ] `https://SEU_DOMINIO` abre o sistema
- [ ] Senha do `PLATFORM_ADMIN` alterada

---

## Observações

- Backend escuta só em `127.0.0.1:3000`; a internet acessa via Nginx (80/443).
- Dados no volume Docker `autogestao-data`.
- Não commite `.env` nem backups com senhas.
- Renovação Let's Encrypt: automática; teste com `sudo certbot renew --dry-run`.
