# AutoGestão Serviços — SaaS v3.0

Plataforma de gestão de **Ordens de Serviço**, **Medições** e **RDO** — agora com suporte a **multi-tenant + cobrança mensal**.

**Arquitetura:**
- Frontend React (build estático)
- API REST Flask + Gunicorn
- Banco **SQLite3** (fonte da verdade) — preparado para PostgreSQL
- Sessões persistidas no SQLite (multi-worker)
- **Multi-tenant** com isolamento por `tenant_id`
- **Billing** via Stripe (Checkout + Customer Portal + Webhooks)
- Trial de 14 dias + planos Starter / Professional / Enterprise

> Documentação SaaS: [SAAS_ARCHITECTURE.md](./SAAS_ARCHITECTURE.md)  
> Guia rápido: [SAAS_QUICKSTART.md](./SAAS_QUICKSTART.md)

---

## Subir em produção

```bash
docker compose up -d --build
```

Acesse: **http://localhost:3000**

```bash
docker compose logs -f
docker compose down
docker compose up -d --build
```

O volume `autogestao-data` persiste o arquivo SQLite. Faça backup periódico.

---

## Credenciais iniciais

| Perfil | E-mail | Senha |
|--------|--------|-------|
| Administrador | admin@autogestao.com.br | admin |
| Gerente | gestor@autogestao.com.br | gestor |
| Técnico | tecnico@autogestao.com.br | tec |
| Financeiro | financeiro@autogestao.com.br | fin |

Altere as senhas no primeiro acesso (menu **Usuários**).

---

## Checklist de produção real

1. Trocar todas as senhas padrão
2. Colocar HTTPS (Caddy/Nginx + Let's Encrypt) na frente do container
3. Backup diário do volume `autogestao-data`
4. Firewall: expor só 80/443 do proxy
5. Monitorar `/api/health`
6. Para muita concorrência de escrita, planejar migração futura para PostgreSQL

### Proxy Caddy (exemplo)

```caddyfile
seu-dominio.com.br {
    reverse_proxy localhost:3000
}
```

---

## Desenvolvimento local

```bash
# Terminal 1 — API
pip install -r requirements.txt
python wsgi.py
# ou: python -m python.api

# Terminal 2 — Frontend
npm install
npm run dev
# Vite em http://localhost:5173 com proxy /api → :3000
```

---

## Estrutura

```
├── Dockerfile / docker-compose.yml / wsgi.py
├── python/
│   ├── api.py      ← API REST + sessões SQLite
│   ├── db.py       ← Schema
│   ├── bridge.py   ← Import/Export
│   └── seed.py     ← Dados iniciais
├── src/
│   ├── services/storage.ts  ← Cliente API
│   └── ...
└── data/           ← SQLite (volume Docker)
```

**Versão:** 2.5-prod

---

## SaaS — acessos

| Perfil | E-mail | Senha padrão |
|--------|--------|--------------|
| Admin da empresa (tenant) | admin@autogestao.com.br | admin |
| **Super-admin da plataforma** | platform@autogestao.com.br | platform_admin |

Documentação: [SAAS_QUICKSTART.md](./SAAS_QUICKSTART.md) · [SAAS_ARCHITECTURE.md](./SAAS_ARCHITECTURE.md)
