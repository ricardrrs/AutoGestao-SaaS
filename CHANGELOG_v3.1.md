# AutoGestão SaaS — Changelog v3.1

**Data:** 2026-12-09  
**Versão:** 3.1-saas

## Fase A — Segurança e isolamento

- **Hash de senhas (bcrypt)** em signup, login, reset e sync de usuários
- **Migração automática** de senhas em texto puro → bcrypt no login
- **Isolamento de tenant reforçado**: listagens sem `tenant_id` retornam vazio
- **`require_active_subscription`** aplicado em POST/DELETE de entidades e PUT `/api/state`
- **Feature gating** de limites do plano (users / companies / clients) nas criações
- Remoção de fallbacks de DELETE sem tenant
- Senhas nunca são devolvidas nas listagens de usuários

## Fase B — Robustez e produção

- **CORS** configurável via `FRONTEND_URL` + headers de segurança
- **Health check** enriquecido (`/api/health`): bcrypt, DB ok, Stripe, versão
- **Soft-delete** (`deleted_at`) em todas as tabelas de negócio (migration automática)
- Logs estruturados básicos (`logging`)
- Carregamento de `.env` via `python-dotenv` no boot
- `.env.example` atualizado
- Validação de força de senha no signup e reset

## Fase C — SaaS (parcial)

- Platform Admin: reset de senha com bcrypt (não devolve senha em texto)
- Índice em `users.email` para login mais rápido
- Preparação de variáveis para PostgreSQL futuro (`DATABASE_URL`)
- CRUD por entidade continua disponível; full-state sync mantido para compatibilidade

## Arquivos novos / alterados

| Arquivo | Mudança |
|---------|---------|
| `python/security.py` | **NOVO** — hash, verify, migrate, validate |
| `python/api.py` | bcrypt, CORS, middleware, soft-delete, limites |
| `python/db.py` | coluna `deleted_at` + índice email |
| `python/bridge.py` | hash de senhas no sync |
| `python/platform_admin.py` | reset com bcrypt |
| `.env.example` | variáveis atualizadas |
| `CHANGELOG_v3.1.md` | este arquivo |

## Como atualizar

1. Substitua os arquivos do ZIP na instalação
2. `pip install -r requirements.txt` (garanta `bcrypt>=4.0.0`)
3. Reinicie a API — a migration de `deleted_at` e rehash de senhas ocorre automaticamente
4. Senhas legadas em texto puro continuam funcionando e são migradas no primeiro login

## Credenciais de teste (seed)

| Perfil | E-mail | Senha |
|--------|--------|-------|
| Admin | admin@autogestao.com.br | admin |
| Gerente | gestor@autogestao.com.br | gestor |
| Técnico | tecnico@autogestao.com.br | tec |
| Financeiro | financeiro@autogestao.com.br | fin |
| Platform Admin | platform@autogestao.com.br | platform_admin |

> Após o primeiro login, as senhas passam a ser armazenadas como hash bcrypt.
