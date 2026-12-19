# AutoGestão SaaS — Guia Rápido de Ativação

## O que já foi implementado (Fase 1)

| Item | Status |
|------|--------|
| Documento de arquitetura | `SAAS_ARCHITECTURE.md` |
| Tabelas `tenants`, `plans`, `subscriptions`, `billing_events` | ✅ |
| Coluna `tenant_id` nas tabelas de negócio | ✅ (migration segura) |
| Migração automática de instalação legada → tenant default | ✅ |
| Módulo `python/billing.py` (Stripe + planos + limites) | ✅ |
| Endpoint `POST /api/signup` | ✅ |
| Endpoint `GET  /api/billing` | ✅ |
| Endpoint `GET  /api/billing/plans` | ✅ |
| Endpoint `POST /api/billing/checkout` | ✅ |
| Endpoint `POST /api/billing/portal` | ✅ |
| Endpoint `POST /api/billing/webhook` | ✅ |
| Login retorna `tenantId` + `billing` | ✅ |
| Seed dos 4 planos (Trial / Starter / Professional / Enterprise) | ✅ |

---

## Como testar agora

### 1. Instalar dependências novas
```bash
pip install -r requirements.txt
```

### 2. (Opcional) Configurar Stripe
```bash
cp .env.example .env
# Edite .env com suas chaves de teste do Stripe
```

Sem Stripe configurado o sistema funciona em modo trial (14 dias).  
Checkout e Portal retornam erro amigável até as chaves serem preenchidas.

### 3. Subir a API
```bash
python wsgi.py
# ou: python -m python.api
```

### 4. Criar uma conta nova (signup)
```bash
curl -X POST http://localhost:3000/api/signup \
  -H "Content-Type: application/json" \
  -d '{
    "companyName": "Minha Engenharia Ltda",
    "name": "João Silva",
    "email": "joao@minhaengenharia.com.br",
    "password": "senha123",
    "document": "12.345.678/0001-99",
    "phone": "11999999999"
  }'
```

Resposta inclui `token`, `tenant` e `user`.

### 5. Consultar billing
```bash
curl http://localhost:3000/api/billing \
  -H "Authorization: Bearer SEU_TOKEN"
```

### 6. Listar planos
```bash
curl http://localhost:3000/api/billing/plans
```

---

## Configurar Stripe (produção / teste)

1. Crie uma conta em [stripe.com](https://stripe.com)
2. Dashboard → **Products** → crie:
   - **AutoGestão Starter** → preço recorrente R$ 97,00 / mês
   - **AutoGestão Professional** → preço recorrente R$ 197,00 / mês
3. Copie os **Price IDs** (`price_...`) para o `.env`
4. Dashboard → **Developers → Webhooks** → Add endpoint:
   - URL: `https://seu-dominio.com.br/api/billing/webhook`
   - Eventos: `checkout.session.completed`, `customer.subscription.*`, `invoice.paid`, `invoice.payment_failed`
5. Copie o **Signing secret** (`whsec_...`) para o `.env`

---

## Fase 2 — Frontend (implementado)

| Item | Arquivo |
|------|---------|
| API client billing/signup | `src/services/billingApi.ts` |
| Tela de cadastro | `src/views/SignupView.tsx` |
| Tela de assinatura/planos | `src/views/BillingView.tsx` |
| Banner trial / pagamento | `src/components/SubscriptionBanner.tsx` |
| Link “Criar trial” no login | `src/views/LoginView.tsx` |
| Menu “Assinatura & Planos” | `src/components/Sidebar.tsx` |
| Integração no App | `src/App.tsx` |
| Filtro `tenant_id` nas listagens API | `python/api.py` |

### Fluxo do usuário
1. Na tela de login clique em **Criar trial gratuito**
2. Preencha empresa + dados → entra autenticado
3. Banner avisa quando o trial está acabando
4. Menu lateral → **Assinatura & Planos** → Checkout Stripe ou Portal

---

## Isolamento de dados (importante)

A partir de agora todo registro novo deve gravar `tenant_id`.  
A migration já preencheu os registros antigos com o tenant `tenant_default`.

Nas próximas iterações as rotas de listagem/criação precisam filtrar por `g.tenant_id`.  
Isso ainda é trabalho parcial — o filtro completo por tenant nas listagens é a próxima melhoria de segurança.

---

## Estrutura de planos padrão

| Código         | Preço      | Usuários | Empresas | Clientes   |
|----------------|------------|----------|----------|------------|
| `trial`        | R$ 0       | 3        | 1        | 20         |
| `starter`      | R$ 97/mês  | 5        | 2        | 100        |
| `professional` | R$ 197/mês | 15       | 5        | Ilimitado  |
| `enterprise`   | Sob consulta | ∞      | ∞        | ∞          |

Preços e limites são editáveis direto na tabela `plans` (ou via seed).

## Restore multi-tenant (produção)

O import/restore via `/api/state` (Ajustes → Restaurar Backup) agora é **isolado por tenant**:

1. Apaga/substitui **somente** registros do `tenant_id` do usuário logado
2. Carimba `tenant_id` em todos os registros importados (backup v2 sem o campo funciona)
3. Em conflito de e-mail entre tenants, o e-mail importado recebe sufixo `+{tenant}`
4. Export (`GET /api/state`) devolve **apenas** dados do tenant autenticado

**Backup da versão anterior:** pode restaurar normalmente logado na conta da empresa destino.
Não use restore em um tenant se a intenção for popular outro — faça login na conta correta antes.

## Backup e restauração (tabelas cobertas)

O export/import via **Ajustes → Backup** e `GET/PUT /api/state` inclui:

| Chave JSON | Tabela SQLite |
|------------|---------------|
| companies / company | companies |
| users | users |
| clients | clients |
| services | services |
| **contracts** | **contracts** |
| **equipmentTags** | **equipment_tags** (TAGs) |
| launchAssets | launch_assets |
| teamMembers | team_members |
| quotes | quotes |
| workOrders | work_orders |
| dailyReports | daily_reports |
| timeSheets | time_sheets |
| measurementBulletins | measurement_bulletins |
| transactions | transactions |

Backups da versão anterior são normalizados automaticamente:
- aliases (`contratos`, `tags`, `equipment`, `contractList`, …)
- `code` → `tag` nas TAGs
- `title`/`name` em contratos

O restore é **isolado por tenant** (não apaga dados de outras empresas).

### Tour de onboarding

Ao concluir ou pular o tour, o sistema grava `tour_completed_at` na tabela `users`.
Recarregar a página **não** reabre o tour para o mesmo usuário.
Endpoint: `POST /api/me/tour-complete`.

### Super-admin da plataforma

| E-mail | Senha (padrão) |
|--------|----------------|
| platform@autogestao.com.br | platform_admin |

Variáveis: `PLATFORM_ADMIN_EMAIL`, `PLATFORM_ADMIN_PASSWORD`.

### Endpoints de backup

| Método | Rota | Quem | Conteúdo |
|--------|------|------|----------|
| GET | `/api/backup/json` | Usuário autenticado (tenant) | JSON completo de **todas** as tabelas do tenant (lido do SQLite) |
| GET | `/api/state` | Usuário autenticado | Mesmo conteúdo (formato estado) |
| PUT | `/api/state` | Usuário autenticado | Restaura JSON no SQLite (isolado por tenant) |
| GET | `/api/backup/sqlite` | Super-admin plataforma | Arquivo `autogestao.db` inteiro |

Na tela **Ajustes**, use **Exportar Backup Completo (.JSON)** — o arquivo inclui `counts` com a quantidade de cada entidade (contracts, equipmentTags, etc.).
