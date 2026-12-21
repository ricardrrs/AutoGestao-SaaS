# Deploy AutoGestão SaaS — AWS EC2 (Linux)

Repositório: https://github.com/ricardrrs/AutoGestao-SaaS  
Stack: Docker (frontend Vite build + Flask/Gunicorn na porta **3000**)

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
     | Custom TCP | 3000 | 0.0.0.0/0 *(opcional, se não usar Nginx)* |
3. Crie/associe um **key pair** `.pem` e baixe o arquivo
4. Anote o **IP público** da instância

---

## 2. Conectar na instância

```bash
chmod 400 sua-chave.pem
# Amazon Linux:
ssh -i sua-chave.pem ec2-user@SEU_IP_PUBLICO
# Ubuntu:
# ssh -i sua-chave.pem ubuntu@SEU_IP_PUBLICO
```

---

## 3. Instalar Docker e Git

### Amazon Linux 2023

```bash
sudo dnf update -y
sudo dnf install -y git
sudo dnf install -y docker
sudo systemctl enable --now docker
sudo usermod -aG docker $USER

# Docker Compose plugin
sudo mkdir -p /usr/local/lib/docker/cli-plugins
sudo curl -SL "https://github.com/docker/compose/releases/latest/download/docker-compose-linux-x86_64" \
  -o /usr/local/lib/docker/cli-plugins/docker-compose
sudo chmod +x /usr/local/lib/docker/cli-plugins/docker-compose

# Reabra o SSH (para grupo docker valer)
exit
```

### Ubuntu 22.04

```bash
sudo apt update && sudo apt upgrade -y
sudo apt install -y git ca-certificates curl
curl -fsSL https://get.docker.com | sudo sh
sudo usermod -aG docker $USER
exit   # reconecte via SSH
```

Verifique:

```bash
docker --version
docker compose version
```

---

## 4. Clonar o repositório e configurar

```bash
cd ~
git clone https://github.com/ricardrrs/AutoGestao-SaaS.git
cd AutoGestao-SaaS

cp .env.example .env
nano .env   # ou: vi .env
```

**Variáveis importantes no `.env`:**

```env
# Use o IP público ou domínio da instância
FRONTEND_URL=http://SEU_IP_PUBLICO:3000

PORT=3000
HOST=0.0.0.0
FLASK_DEBUG=0

# Troque a senha do super-admin
PLATFORM_ADMIN_EMAIL=platform@autogestao.com.br
PLATFORM_ADMIN_PASSWORD=SENHA_FORTE_AQUI

# Stripe (opcional — deixe vazio se não usar billing ainda)
STRIPE_SECRET_KEY=
STRIPE_PUBLISHABLE_KEY=
STRIPE_WEBHOOK_SECRET=
STRIPE_PRICE_STARTER=
STRIPE_PRICE_PROFESSIONAL=
```

---

## 5. Subir a aplicação

```bash
cd ~/AutoGestao-SaaS
docker compose up -d --build
```

Aguarde o build (Node + Python). Depois:

```bash
docker compose ps
docker compose logs -f --tail=100
curl -s http://127.0.0.1:3000/api/health
```

Abra no navegador: `http://SEU_IP_PUBLICO:3000`

---

## 6. (Recomendado) Nginx + HTTPS

### Instalar Nginx

```bash
# Amazon Linux 2023
sudo dnf install -y nginx
sudo systemctl enable --now nginx

# Ubuntu
# sudo apt install -y nginx
# sudo systemctl enable --now nginx
```

### Proxy reverso (porta 80 → 3000)

```bash
sudo tee /etc/nginx/conf.d/autogestao.conf >/dev/null <<'EOF'
server {
    listen 80;
    server_name SEU_DOMINIO_OU_IP;

    client_max_body_size 50M;

    location / {
        proxy_pass http://127.0.0.1:3000;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_read_timeout 120s;
    }
}
EOF

sudo nginx -t && sudo systemctl reload nginx
```

Atualize no `.env`:

```env
FRONTEND_URL=http://SEU_DOMINIO_OU_IP
```

E reinicie o container:

```bash
cd ~/AutoGestao-SaaS
docker compose up -d
```

### HTTPS com Let's Encrypt (domínio apontando para o IP)

```bash
# Amazon Linux — certbot via snap ou pip; Ubuntu:
sudo apt install -y certbot python3-certbot-nginx
sudo certbot --nginx -d seudominio.com.br
```

Depois use `FRONTEND_URL=https://seudominio.com.br`.

---

## 7. Atualizar o sistema (após novos commits)

```bash
cd ~/AutoGestao-SaaS
git pull origin main
docker compose up -d --build
```

Ou use o script:

```bash
bash scripts/deploy-aws.sh
```

---

## 8. Comandos úteis

```bash
# Status
docker compose ps

# Logs
docker compose logs -f

# Parar
docker compose down

# Backup do banco SQLite (volume Docker)
docker run --rm -v autogestao-saas_autogestao-data:/data -v $(pwd):/backup alpine \
  tar czf /backup/backup-data-$(date +%Y%m%d).tar.gz -C /data .
```

> O nome do volume pode variar (`docker volume ls | grep autogestao`).

---

## 9. Checklist rápido

- [ ] Security Group com portas 22, 80 (e 443 se HTTPS)
- [ ] Docker + Compose instalados
- [ ] `git clone` do repositório
- [ ] `.env` com `FRONTEND_URL` e senha admin alterada
- [ ] `docker compose up -d --build`
- [ ] Health: `curl http://127.0.0.1:3000/api/health`
- [ ] Acesso pelo IP/domínio no navegador
- [ ] (Opcional) Nginx + SSL

---

## Observações

- Dados persistem no volume Docker `autogestao-data` (SQLite em `/app/data`).
- Não commite o arquivo `.env` nem backups com senhas.
- Para produção com muitos usuários, considere migrar SQLite → PostgreSQL (`DATABASE_URL` no `.env.example`).
