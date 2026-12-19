# AutoGestão Serviços — Arquitetura SaaS Multi-tenant

**Versão:** 3.0-saas  
**Objetivo:** Transformar o sistema single-tenant (self-hosted) em plataforma SaaS com cobrança mensal recorrente.

---

## 1. Visão Geral

| Antes (v2.5)              | Depois (SaaS)                          |
|---------------------------|----------------------------------------|
| 1 instalação = 1 empresa  | 1 instalação = N tenants (clientes)   |
| SQLite local              | SQLite (MVP) → PostgreSQL (produção)  |
| Sem cobrança              | Assinatura mensal via Stripe          |
| Admin único do sistema    | Super-admin + Admin por tenant        |
| Dados misturados          | Isolamento por `tenant_id`            |

---

## 2. Modelo de Multi-tenancy

**Estratégia escolhida:** Shared Database + Row-Level Isolation (`tenant_id`)

- Todas as tabelas de negócio recebem a coluna `tenant_id`.
- Queries sempre filtram por `tenant_id` do usuário logado.
- Simples de implementar e migrar a partir do código atual.
- Mais tarde pode evoluir para Schema-per-tenant ou Database-per-tenant se necessário.

### Hierarquia

```
SaaS Platform (você)
 └── Tenant (empresa que assina o SaaS)
      ├── Subscription (plano + status)
      ├── Users (admin, gerente, técnico, financeiro...)
      ├── Companies / Filiais (já existiam)
      ├── Clients, Contracts, Work Orders, RDOs, etc.
```

> **Importante:** A tabela `companies` continua existindo **dentro** do tenant.  
> O Tenant é a organização que paga. Dentro dela o cliente continua cadastrando suas próprias empresas/filiais.

---

## 3. Novas Tabelas

### `tenants`
```sql
id, name, slug, document (CNPJ), email, phone,
status (trial | active | past_due | cancelled | suspended),
trial_ends_at, plan_id, stripe_customer_id,
created_at, updated_at
```

### `plans`
```sql
id, code, name, description,
price_cents, currency (BRL), interval (month),
max_users, max_companies, max_clients,
features (JSON), is_active, sort_order
```

### `subscriptions`
```sql
id, tenant_id, plan_id,
stripe_subscription_id, status,
current_period_start, current_period_end,
cancel_at_period_end, created_at, updated_at
```

### `billing_events` (log de webhooks)
```sql
id, tenant_id, event_type, stripe_event_id,
payload (JSON), processed_at
```

### Alterações nas tabelas existentes
- `users`: adicionar `tenant_id` + `is_owner` (boolean)
- Todas as demais tabelas de negócio: adicionar `tenant_id`

---

## 4. Planos Sugeridos (configuráveis)

| Plano          | Preço     | Usuários | Empresas/Filiais | Clientes | Recursos extras          |
|----------------|-----------|----------|------------------|----------|--------------------------|
| **Trial**      | R$ 0      | 3        | 1                | 20       | 14 dias                  |
| **Starter**    | R$ 97/mês | 5        | 2                | 100      | —                        |
| **Professional**| R$ 197/mês| 15       | 5                | Ilimitado| Relatórios avançados     |
| **Enterprise** | Sob consulta | Ilimitado | Ilimitado     | Ilimitado| SLA, white-label, API    |

Os preços e limites ficam na tabela `plans` e podem ser alterados sem deploy.

---

## 5. Fluxo de Cadastro e Cobrança

1. **Landing / Signup** → usuário cria conta
2. Sistema cria:
   - `tenant` (status = `trial`)
   - `user` owner (role = `admin`, `is_owner = true`)
   - `subscription` em trial
3. Após 14 dias (ou antes, se quiser):
   - Redireciona para **Stripe Checkout**
4. Webhook `checkout.session.completed` / `customer.subscription.*`:
   - Atualiza status do tenant e da subscription
5. Cliente acessa o **Stripe Customer Portal** para:
   - Trocar cartão
   - Cancelar
   - Ver faturas

### Feature Gating
Middleware verifica:
- Status da subscription (`active` ou `trial` válido)
- Limites do plano (quantidade de usuários, etc.)

Se estiver `past_due` ou `cancelled` → bloqueia criação de novos registros e mostra banner de pagamento.

---

## 6. Autenticação e Segurança

- Login continua por e-mail + senha (hash bcrypt).
- Token de sessão passa a carregar `tenant_id`.
- Todas as rotas de API (exceto `/api/auth/*` e webhooks) exigem:
  1. Token válido
  2. `tenant_id` do token
  3. Recurso pertence ao mesmo `tenant_id`
- Super-admin (plataforma) tem rota separada `/api/platform/*` e não pertence a nenhum tenant.

---

## 7. Stack de Cobrança

**Primário:** Stripe Billing  
- Checkout Session (modo subscription)
- Customer Portal
- Webhooks assinados

**Alternativa futura (Brasil):** Mercado Pago Subscriptions ou Asaas.

Variáveis de ambiente necessárias:
```
STRIPE_SECRET_KEY=
STRIPE_PUBLISHABLE_KEY=
STRIPE_WEBHOOK_SECRET=
STRIPE_PRICE_STARTER=
STRIPE_PRICE_PROFESSIONAL=
FRONTEND_URL=https://app.seudominio.com.br
```

---

## 8. Frontend — Novas Telas

| Tela                    | Descrição                                      |
|-------------------------|------------------------------------------------|
| `/signup`               | Cadastro de nova empresa (tenant)              |
| `/billing`              | Status da assinatura + botão "Gerenciar"       |
| `/plans`                | Comparativo de planos (upgrade)                |
| Banner global           | Aviso de trial expirando / pagamento pendente  |
| Super-admin (opcional)  | Lista de tenants, métricas, suspensão          |

---

## 9. Roadmap de Implementação

### Fase 1 — Fundação (esta entrega)
- [x] Documento de arquitetura
- [ ] Schema: `tenants`, `plans`, `subscriptions`, `billing_events`
- [ ] `tenant_id` nas tabelas principais + migration segura
- [ ] Módulo `billing.py` + rotas de webhook e checkout
- [ ] Seed dos planos padrão
- [ ] Middleware de isolamento por tenant
- [ ] Atualização do login para carregar tenant

### Fase 2 — Frontend + UX ✅
- [x] Tela de Signup (`SignupView`)
- [x] Tela de Billing / Gerenciar assinatura (`BillingView`)
- [x] Banner de status da assinatura (`SubscriptionBanner`)
- [x] Menu lateral + rota `billing` no App
- [x] Filtro por `tenant_id` nas listagens da API
- [ ] Feature gating fino (bloquear botões de criar ao atingir limite do plano)

### Fase 3 — Produção
- Migração para PostgreSQL (recomendado)
- Domínio + HTTPS + e-mail transacional
- Monitoramento de webhooks e dunning
- Painel super-admin

---

## 10. Decisões Técnicas Importantes

1. **SQLite no MVP** é aceitável para validar o produto.  
   Quando houver > 20–30 tenants ativos, migrar para PostgreSQL.

2. **Não quebrar o sistema atual**:  
   O tenant “default” ou a instalação existente pode ser migrada para um tenant especial para não perder dados.

3. **Isolamento rigoroso**:  
   Nunca confiar apenas no frontend. Todo endpoint de escrita/leitura filtra por `tenant_id`.

4. **Preços em centavos** (`price_cents`) para evitar problemas de ponto flutuante.

---

## 11. Próximos passos imediatos no código

Os arquivos abaixo serão criados/alterados nesta etapa:

```
python/
  db.py              ← novas tabelas + upgrades de schema
  billing.py         ← lógica Stripe + planos
  api.py             ← rotas /api/billing/*, webhook, middleware tenant
  seed.py            ← planos padrão + tenant de demonstração
requirements.txt     ← stripe, bcrypt (se ainda não houver)
.env.example         ← variáveis Stripe
```

---

*Documento vivo — atualize conforme o produto evoluir.*
