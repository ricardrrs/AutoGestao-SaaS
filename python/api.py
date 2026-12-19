#!/usr/bin/env python3
"""
AutoGestão Serviços — API REST de Produção (Flask + SQLite3)
Fonte única da verdade. Sessões persistidas no SQLite (multi-worker safe).
Versão 3.1-saas: bcrypt, isolamento tenant reforçado, feature gating, CORS, soft-delete.
"""

import os
import sys
import json
import secrets
import logging
from datetime import datetime, timedelta
from functools import wraps

from flask import Flask, request, jsonify, send_from_directory, g, abort

BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(BASE_DIR, 'python'))
DIST_DIR = os.path.join(BASE_DIR, 'dist')
DATA_DIR = os.path.join(BASE_DIR, 'data')

from db import get_connection, init_db, get_stats, DB_PATH
from bridge import sync_from_json, export_all_json
from security import (
    hash_password,
    verify_password,
    migrate_password_if_needed,
    validate_password_strength,
    sanitize_email,
)

app = Flask(__name__, static_folder=None)
app.config['JSON_AS_ASCII'] = False
app.config['MAX_CONTENT_LENGTH'] = 32 * 1024 * 1024

TOKEN_TTL_HOURS = 24
APP_VERSION = '3.1-saas'

logger = logging.getLogger('autogestao')
if not logger.handlers:
    logging.basicConfig(
        level=logging.INFO,
        format='%(asctime)s [%(levelname)s] %(name)s: %(message)s',
    )


# -------------------- CORS + Security headers --------------------

@app.after_request
def add_cors_headers(response):
    origin = request.headers.get('Origin', '*')
    allowed = os.environ.get('FRONTEND_URL', '').strip()
    if allowed and origin.startswith(('http://localhost', 'http://127.0.0.1')):
        response.headers['Access-Control-Allow-Origin'] = origin
    elif allowed:
        response.headers['Access-Control-Allow-Origin'] = allowed
    else:
        response.headers['Access-Control-Allow-Origin'] = origin or '*'
    response.headers['Access-Control-Allow-Headers'] = 'Authorization, Content-Type, X-Requested-With'
    response.headers['Access-Control-Allow-Methods'] = 'GET, POST, PUT, PATCH, DELETE, OPTIONS'
    response.headers['Access-Control-Allow-Credentials'] = 'true'
    response.headers['X-Content-Type-Options'] = 'nosniff'
    response.headers['X-Frame-Options'] = 'SAMEORIGIN'
    return response


@app.route('/api/<path:_any>', methods=['OPTIONS'])
@app.route('/api', methods=['OPTIONS'])
def cors_preflight(_any=None):
    return '', 204


def _row_to_dict(row) -> dict:
    if row is None:
        return {}
    return {k: row[k] for k in row.keys()}


def _json_field(value, default=None):
    if value is None:
        return default if default is not None else []
    if isinstance(value, (list, dict)):
        return value
    try:
        return json.loads(value)
    except Exception:
        return default if default is not None else []


def _ensure_sessions_table():
    conn = get_connection()
    conn.execute("""
        CREATE TABLE IF NOT EXISTS sessions (
            token TEXT PRIMARY KEY,
            user_id TEXT NOT NULL,
            user_json TEXT NOT NULL,
            expires_at TEXT NOT NULL,
            created_at TEXT NOT NULL
        )
    """)
    conn.execute("CREATE INDEX IF NOT EXISTS idx_sessions_expires ON sessions(expires_at)")
    conn.commit()
    conn.close()


def create_token(user: dict) -> str:
    token = secrets.token_urlsafe(32)
    expires = (datetime.utcnow() + timedelta(hours=TOKEN_TTL_HOURS)).isoformat() + 'Z'
    user_payload = {
        'id': user['id'],
        'name': user['name'],
        'email': user['email'],
        'role': user['role'],
        'phone': user.get('phone'),
        'department': user.get('department'),
        'status': user.get('status', 'active'),
        'tenantId': user.get('tenant_id') or user.get('tenantId'),
        'isOwner': bool(user.get('is_owner') or user.get('isOwner')),
        'isPlatformAdmin': bool(
            user.get('isPlatformAdmin')
            or user.get('is_platform_admin')
            or user.get('role') == 'platform_admin'
        ),
        'tourCompletedAt': user.get('tour_completed_at') or user.get('tourCompletedAt'),
        'permissions': _json_field(user.get('permissions') or user.get('permissions'), {}),
        'companyIds': _json_field(user.get('company_ids') or user.get('companyIds'), []),
        'clientIds': _json_field(user.get('client_ids') or user.get('clientIds'), []),
    }
    # permissions may already be dict from row
    if isinstance(user.get('permissions'), str):
        user_payload['permissions'] = _json_field(user.get('permissions'), {})
    elif isinstance(user.get('permissions'), dict):
        user_payload['permissions'] = user.get('permissions')

    conn = get_connection()
    # limpa sessões expiradas ocasionalmente
    conn.execute("DELETE FROM sessions WHERE expires_at < ?", (datetime.utcnow().isoformat() + 'Z',))
    conn.execute(
        "INSERT INTO sessions (token, user_id, user_json, expires_at, created_at) VALUES (?, ?, ?, ?, ?)",
        (token, user['id'], json.dumps(user_payload, ensure_ascii=False),
         expires, datetime.utcnow().isoformat() + 'Z')
    )
    conn.commit()
    conn.close()
    return token


def _get_session(token: str):
    if not token:
        return None
    conn = get_connection()
    cur = conn.cursor()
    cur.execute("SELECT * FROM sessions WHERE token = ?", (token,))
    row = cur.fetchone()
    conn.close()
    if not row:
        return None
    if row['expires_at'] < datetime.utcnow().isoformat() + 'Z':
        conn = get_connection()
        conn.execute("DELETE FROM sessions WHERE token = ?", (token,))
        conn.commit()
        conn.close()
        return None
    try:
        user = json.loads(row['user_json'])
    except Exception:
        return None
    return {'user': user, 'token': token}


def revoke_token(token: str):
    conn = get_connection()
    conn.execute("DELETE FROM sessions WHERE token = ?", (token,))
    conn.commit()
    conn.close()


def require_auth(f):
    @wraps(f)
    def decorated(*args, **kwargs):
        auth = request.headers.get('Authorization', '')
        token = auth[7:].strip() if auth.startswith('Bearer ') else ''
        session = _get_session(token)
        if not session:
            return jsonify({'error': 'Não autenticado'}), 401
        g.user = session['user']
        g.token = token
        g.tenant_id = session['user'].get('tenantId') or session['user'].get('tenant_id')
        g.is_platform_admin = bool(
            session['user'].get('isPlatformAdmin')
            or session['user'].get('role') == 'platform_admin'
        )
        return f(*args, **kwargs)
    return decorated


def require_platform_admin(f):
    """Somente super-admin da plataforma SaaS."""
    @wraps(f)
    def decorated(*args, **kwargs):
        auth = request.headers.get('Authorization', '')
        token = auth[7:].strip() if auth.startswith('Bearer ') else ''
        session = _get_session(token)
        if not session:
            return jsonify({'error': 'Não autenticado'}), 401
        user = session['user']
        if not (user.get('isPlatformAdmin') or user.get('role') == 'platform_admin'):
            return jsonify({'error': 'Acesso restrito ao administrador da plataforma'}), 403
        g.user = user
        g.token = token
        g.is_platform_admin = True
        g.tenant_id = None
        return f(*args, **kwargs)
    return decorated


def require_active_subscription(f):
    """Bloqueia escrita se a assinatura do tenant não estiver ativa/trial válido."""
    @wraps(f)
    def decorated(*args, **kwargs):
        from billing import tenant_is_active
        tenant_id = getattr(g, 'tenant_id', None)
        if not tenant_id:
            return jsonify({'error': 'Tenant não identificado'}), 403
        ok, reason = tenant_is_active(tenant_id)
        if not ok:
            return jsonify({
                'error': 'Assinatura inativa ou trial expirado',
                'reason': reason,
                'code': 'subscription_inactive',
            }), 402
        return f(*args, **kwargs)
    return decorated


def ensure_seed():
    """Seed inicial + migração do catálogo + schema SaaS."""
    init_db()
    _ensure_sessions_table()

    # SaaS schema + planos + migração de instalação legada
    try:
        from db import ensure_saas_schema, migrate_existing_to_default_tenant
        from billing import seed_plans
        ensure_saas_schema()
        seed_plans()
        migrate_existing_to_default_tenant()
    except Exception as e:
        print(f'[saas] Aviso ao inicializar schema SaaS: {e}')

    conn = get_connection()
    cur = conn.cursor()
    cur.execute('SELECT COUNT(*) FROM users')
    user_count = cur.fetchone()[0]

    # Detecta catálogo antigo de exemplo (elétrica) ou vazio
    needs_catalog = False
    try:
        cur.execute("SELECT id, name FROM services")
        rows = cur.fetchall() or []
        if len(rows) == 0:
            needs_catalog = True
        else:
            old_ids = {r[0] for r in rows}
            old_markers = {'srv_01', 'srv_02', 'srv_03', 'srv_04', 'srv_05'}
            text_blob = ' '.join((r[1] or '').lower() for r in rows)
            if old_ids & old_markers or 'subestação' in text_blob or 'inversor de frequência' in text_blob:
                needs_catalog = True
    except Exception:
        needs_catalog = True

    needs_contracts = False
    try:
        cur.execute("SELECT COUNT(*) FROM contracts")
        needs_contracts = (cur.fetchone()[0] or 0) == 0
    except Exception:
        needs_contracts = True

    conn.close()

    if user_count == 0:
        try:
            from seed import INITIAL_SEED
            sync_from_json(INITIAL_SEED)
            print('[seed] Dados iniciais carregados.')
        except Exception as e:
            print(f'[seed] Aviso: {e}. Criando admin mínimo.')
            conn = get_connection()
            now = datetime.utcnow().isoformat() + 'Z'
            conn.execute(
                """INSERT OR IGNORE INTO users
                   (id, name, email, password, role, status, created_at)
                   VALUES (?, ?, ?, ?, ?, ?, ?)""",
                ('usr_admin', 'Administrador', 'admin@autogestao.com.br',
                 'admin', 'admin', 'active', now)
            )
            conn.execute(
                """INSERT OR IGNORE INTO companies
                   (id, name, is_default, is_active, created_at)
                   VALUES (?, ?, 1, 1, ?)""",
                ('emp_matriz', 'Minha Empresa', now)
            )
            conn.commit()
            conn.close()
        return

    # Banco já existente: só atualiza catálogo/contratos de exemplo quando necessário
    if needs_catalog or needs_contracts:
        try:
            from seed import INITIAL_SEED
            partial = {}
            if needs_catalog:
                partial['services'] = INITIAL_SEED.get('services', [])
            if needs_contracts:
                partial['contracts'] = INITIAL_SEED.get('contracts', [])
            if partial:
                sync_from_json(partial)
                print(
                    '[seed] Catálogo/contratos de exemplo atualizados:',
                    ', '.join(partial.keys()),
                )
        except Exception as e:
            print(f'[seed] Migração de catálogo: {e}')


# -------------------- Auth --------------------

# /api/health movido para a seção SaaS (versão 3.0-saas)


@app.route('/api/login', methods=['POST'])
def login():
    data = request.get_json(silent=True) or {}
    email = sanitize_email(data.get('email') or '')
    password = data.get('password') or ''
    if not email or not password:
        return jsonify({'error': 'E-mail e senha são obrigatórios'}), 400

    conn = get_connection()
    cur = conn.cursor()
    cur.execute(
        "SELECT * FROM users WHERE lower(email) = ? AND (status = 'active' OR status IS NULL OR status = '')",
        (email,)
    )
    row = cur.fetchone()
    if not row:
        conn.close()
        return jsonify({'error': 'E-mail ou senha incorretos'}), 401

    user = _row_to_dict(row)
    stored_pw = user.get('password') or ''
    ok, needs_rehash = verify_password(password, stored_pw)
    if not ok:
        conn.close()
        return jsonify({'error': 'E-mail ou senha incorretos'}), 401

    # Migração automática de senha em texto puro → bcrypt
    if needs_rehash:
        try:
            migrate_password_if_needed(user['id'], password, stored_pw, conn=conn)
            logger.info('Senha migrada para bcrypt: user_id=%s', user['id'])
        except Exception as e:
            logger.warning('Falha ao migrar senha: %s', e)

    conn.execute(
        "UPDATE users SET last_login = ? WHERE id = ?",
        (datetime.utcnow().isoformat() + 'Z', user['id'])
    )
    conn.commit()
    conn.close()

    token = create_token(user)

    # Enriquecer resposta com dados do tenant/assinatura
    billing_info = None
    tenant_id = user.get('tenant_id')
    if tenant_id:
        try:
            from billing import get_billing_summary
            billing_info = get_billing_summary(tenant_id)
        except Exception:
            pass

    return jsonify({
        'token': token,
        'tenantId': tenant_id,
        'billing': billing_info,
        'user': {
            'id': user['id'],
            'name': user['name'],
            'email': user['email'],
            'role': user['role'],
            'phone': user.get('phone'),
            'department': user.get('department'),
            'status': user.get('status') or 'active',
            'permissions': _json_field(user.get('permissions'), {}),
            'companyIds': _json_field(user.get('company_ids'), []),
            'clientIds': _json_field(user.get('client_ids'), []),
            'tourCompletedAt': user.get('tour_completed_at') or user.get('tourCompletedAt'),
            'tenantId': user.get('tenant_id'),
            'isOwner': bool(user.get('is_owner')),
        }
    })


@app.route('/api/logout', methods=['POST'])
@require_auth
def logout():
    revoke_token(g.token)
    return jsonify({'ok': True})


@app.route('/api/me', methods=['GET'])
@require_auth
def me():
    return jsonify({'user': g.user})



@app.route('/api/me/tour-complete', methods=['POST'])
@require_auth
def me_tour_complete():
    """Marca o onboarding tour como concluído para o usuário logado (persistente no SQLite)."""
    user_id = g.user.get('id')
    if not user_id or user_id == 'platform_admin':
        return jsonify({'ok': True, 'skipped': True})
    now = datetime.utcnow().isoformat() + 'Z'
    conn = get_connection()
    try:
        # garante coluna
        cols = {r[1] for r in conn.execute('PRAGMA table_info(users)').fetchall()}
        if 'tour_completed_at' not in cols:
            conn.execute('ALTER TABLE users ADD COLUMN tour_completed_at TEXT')
        conn.execute(
            'UPDATE users SET tour_completed_at = ? WHERE id = ?',
            (now, user_id),
        )
        conn.commit()
    finally:
        conn.close()
    return jsonify({'ok': True, 'tourCompletedAt': now})


# -------------------- Full state --------------------

@app.route('/api/state', methods=['GET'])
@require_auth
def get_state():
    # Exporta somente dados do tenant autenticado (backup multi-tenant seguro)
    data = export_all_json(getattr(g, 'tenant_id', None))
    return jsonify(data)


@app.route('/api/state', methods=['PUT', 'POST'])
@require_auth
@require_active_subscription
def put_state():
    data = request.get_json(silent=True) or {}
    tenant_id = getattr(g, 'tenant_id', None)
    if not tenant_id and not getattr(g, 'is_platform_admin', False):
        return jsonify({'error': 'Tenant não identificado'}), 403
    # Restore/import isolado: nunca apaga dados de outros tenants
    result = sync_from_json(data, tenant_id=tenant_id)
    return jsonify({'ok': True, 'result': result, 'tenantId': tenant_id})


# -------------------- Entity helpers --------------------

ENTITY_TABLES = {
    'companies': 'companies',
    'users': 'users',
    'clients': 'clients',
    'services': 'services',
    'contracts': 'contracts',
        'shifts': 'shifts',
    'shifts': 'shifts',
    'equipment_tags': 'equipment_tags',
    'launch_assets': 'launch_assets',
    'team_members': 'team_members',
    'quotes': 'quotes',
    'work_orders': 'work_orders',
    'daily_reports': 'daily_reports',
    'time_sheets': 'time_sheets',
    'measurement_bulletins': 'measurement_bulletins',
    'transactions': 'transactions',
}


def list_entities(table: str, tenant_id: str = None):
    """Lista entidades isoladas por tenant. Exclui soft-deleted (deleted_at)."""
    if not tenant_id:
        return []
    conn = get_connection()
    cur = conn.cursor()
    # Detecta se a tabela tem deleted_at
    has_deleted = False
    try:
        cur.execute(f"PRAGMA table_info({table})")
        cols = {r[1] for r in cur.fetchall()}
        has_deleted = 'deleted_at' in cols
    except Exception:
        cols = set()

    where = "tenant_id = ?"
    params = [tenant_id]
    if has_deleted:
        where += " AND (deleted_at IS NULL OR deleted_at = '')"

    try:
        cur.execute(
            f'SELECT * FROM {table} WHERE {where} ORDER BY created_at DESC',
            params,
        )
    except Exception:
        try:
            cur.execute(f'SELECT * FROM {table} WHERE {where}', params)
        except Exception:
            conn.close()
            return []
    rows = [_row_to_dict(r) for r in cur.fetchall()]
    conn.close()
    for r in rows:
        # Nunca devolve hash de senha
        r.pop('password', None)
        for key in list(r.keys()):
            if key in (
                'items', 'materials', 'team', 'photos', 'checklist', 'history',
                'company_ids', 'client_ids', 'permissions', 'requesters', 'equipment_used'
            ):
                r[key] = _json_field(r[key])
    return rows


@app.route('/api/<entity>', methods=['GET'])
@require_auth
def get_entities(entity):
    table = ENTITY_TABLES.get(entity)
    if not table:
        return jsonify({'error': 'Entidade desconhecida'}), 404
    return jsonify(list_entities(table, getattr(g, 'tenant_id', None)))


@app.route('/api/<entity>/<item_id>', methods=['GET'])
@require_auth
def get_entity(entity, item_id):
    table = ENTITY_TABLES.get(entity)
    if not table:
        return jsonify({'error': 'Entidade desconhecida'}), 404
    conn = get_connection()
    cur = conn.cursor()
    tenant_id = getattr(g, 'tenant_id', None)
    if tenant_id:
        cur.execute(
            f'SELECT * FROM {table} WHERE id = ? AND tenant_id = ?',
            (item_id, tenant_id),
        )
    else:
        cur.execute(f'SELECT * FROM {table} WHERE id = ?', (item_id,))
    row = cur.fetchone()
    conn.close()
    if not row:
        return jsonify({'error': 'Não encontrado'}), 404
    data = _row_to_dict(row)
    for key in list(data.keys()):
        if key in (
            'items', 'materials', 'team', 'photos', 'checklist', 'history',
            'company_ids', 'client_ids', 'permissions', 'requesters', 'equipment_used'
        ):
            data[key] = _json_field(data[key])
    return jsonify(data)


@app.route('/api/<entity>', methods=['POST'])
@require_auth
@require_active_subscription
def create_or_replace_entity(entity):
    table = ENTITY_TABLES.get(entity)
    if not table:
        return jsonify({'error': 'Entidade desconhecida'}), 404
    payload = request.get_json(silent=True)
    if payload is None:
        return jsonify({'error': 'JSON inválido'}), 400

    key_map = {
        'companies': 'companies',
        'users': 'users',
        'clients': 'clients',
        'services': 'services',
        'contracts': 'contracts',
        'shifts': 'shifts',
        'quotes': 'quotes',
        'work_orders': 'workOrders',
        'daily_reports': 'dailyReports',
        'time_sheets': 'timeSheets',
        'measurement_bulletins': 'measurementBulletins',
        'transactions': 'transactions',
    }
    bridge_key = key_map.get(entity)
    if not bridge_key:
        return jsonify({'error': 'Entidade desconhecida'}), 404

    items = payload if isinstance(payload, list) else [payload]
    tenant_id = getattr(g, 'tenant_id', None)
    if not tenant_id and not getattr(g, 'is_platform_admin', False):
        return jsonify({'error': 'Tenant não identificado'}), 403

    # Feature gating: limites do plano para recursos sensíveis
    limit_resource = {'users': 'users', 'companies': 'companies', 'clients': 'clients'}.get(entity)
    if limit_resource and tenant_id:
        try:
            from billing import check_plan_limits
            # Conta quantos itens novos (sem id existente) estão no payload
            new_items = [it for it in items if isinstance(it, dict) and not it.get('id')]
            if new_items:
                ok_lim, reason = check_plan_limits(tenant_id, limit_resource)
                if not ok_lim:
                    return jsonify({
                        'error': 'Limite do plano atingido',
                        'reason': reason,
                        'code': 'plan_limit',
                    }), 402
        except Exception as e:
            logger.warning('check_plan_limits falhou: %s', e)

    # Garante tenant_id e hasheia senhas de usuários
    stamped = []
    for it in items:
        if isinstance(it, dict):
            row = dict(it)
            if tenant_id and not row.get('tenantId') and not row.get('tenant_id'):
                row['tenantId'] = tenant_id
            # Hash de senha se estiver enviando password em texto
            if entity == 'users' and row.get('password') and not str(row.get('password', '')).startswith('$2'):
                try:
                    row['password'] = hash_password(str(row['password']))
                except Exception:
                    pass
            stamped.append(row)
        else:
            stamped.append(it)

    # replace_missing=False: NÃO apaga outras propostas/OS/etc. ao salvar um item
    sync_from_json({bridge_key: stamped}, tenant_id=tenant_id, replace_missing=False)
    return jsonify({'ok': True, 'count': len(stamped), 'tenantId': tenant_id})


@app.route('/api/<entity>/<item_id>', methods=['DELETE'])
@require_auth
@require_active_subscription
def delete_entity(entity, item_id):
    table = ENTITY_TABLES.get(entity)
    if not table:
        return jsonify({'error': 'Entidade desconhecida'}), 404
    if entity == 'users' and g.user.get('role') != 'admin':
        return jsonify({'error': 'Apenas admin pode excluir usuários'}), 403

    tenant_id = getattr(g, 'tenant_id', None)
    if not tenant_id and not getattr(g, 'is_platform_admin', False):
        return jsonify({'error': 'Tenant não identificado'}), 403

    conn = get_connection()
    # Soft-delete quando a coluna deleted_at existir; senão hard-delete isolado por tenant
    try:
        cur = conn.cursor()
        cur.execute(f"PRAGMA table_info({table})")
        cols = {r[1] for r in cur.fetchall()}
        if 'deleted_at' in cols:
            now = datetime.utcnow().isoformat() + 'Z'
            if tenant_id:
                conn.execute(
                    f"UPDATE {table} SET deleted_at = ? WHERE id = ? AND tenant_id = ?",
                    (now, item_id, tenant_id),
                )
            else:
                conn.execute(
                    f"UPDATE {table} SET deleted_at = ? WHERE id = ?",
                    (now, item_id),
                )
        else:
            if tenant_id:
                conn.execute(
                    f'DELETE FROM {table} WHERE id = ? AND tenant_id = ?',
                    (item_id, tenant_id),
                )
            else:
                return jsonify({'error': 'Operação não permitida sem tenant'}), 403
        conn.commit()
    finally:
        conn.close()
    return jsonify({'ok': True})


# -------------------- SaaS: Signup + Billing --------------------

@app.route('/api/signup', methods=['POST'])
def signup():
    """
    Cria um novo tenant (empresa) + usuário owner em trial de 14 dias.
    Body: { companyName, name, email, password, document?, phone? }
    """
    data = request.get_json(silent=True) or {}
    company_name = (data.get('companyName') or data.get('company_name') or '').strip()
    name = (data.get('name') or '').strip()
    email = sanitize_email(data.get('email') or '')
    password = data.get('password') or ''
    document = (data.get('document') or '').strip()
    phone = (data.get('phone') or '').strip()

    if not company_name or not name or not email or not password:
        return jsonify({'error': 'companyName, name, email e password são obrigatórios'}), 400
    ok_pw, pw_msg = validate_password_strength(password)
    if not ok_pw:
        return jsonify({'error': pw_msg}), 400

    # E-mail já existe?
    conn = get_connection()
    cur = conn.cursor()
    cur.execute("SELECT id FROM users WHERE lower(email) = ?", (email,))
    if cur.fetchone():
        conn.close()
        return jsonify({'error': 'E-mail já cadastrado'}), 409
    conn.close()

    try:
        from billing import create_tenant
        tenant = create_tenant(
            name=company_name,
            email=email,
            document=document,
            phone=phone,
            plan_code='trial',
        )
    except Exception as e:
        return jsonify({'error': f'Falha ao criar tenant: {e}'}), 500

    # Cria usuário owner com senha hasheada
    user_id = secrets.token_hex(8)
    now = datetime.utcnow().isoformat() + 'Z'
    hashed = hash_password(password)
    conn = get_connection()
    conn.execute(
        """
        INSERT INTO users
        (id, tenant_id, name, email, password, role, status, is_owner, created_at)
        VALUES (?, ?, ?, ?, ?, 'admin', 'active', 1, ?)
        """,
        (user_id, tenant['id'], name, email, hashed, now),
    )
    # Cria empresa padrão dentro do tenant
    company_id = secrets.token_hex(8)
    conn.execute(
        """
        INSERT INTO companies
        (id, tenant_id, name, document, email, phone, is_default, is_active, created_at)
        VALUES (?, ?, ?, ?, ?, ?, 1, 1, ?)
        """,
        (company_id, tenant['id'], company_name, document, email, phone, now),
    )
    conn.commit()
    conn.close()
    logger.info('Novo tenant criado: %s (%s)', tenant['id'], company_name)

    user = {
        'id': user_id,
        'tenant_id': tenant['id'],
        'name': name,
        'email': email,
        'role': 'admin',
        'status': 'active',
        'is_owner': 1,
        'company_ids': json.dumps([company_id]),
        'permissions': {},
    }
    token = create_token(user)

    return jsonify({
        'token': token,
        'tenant': tenant,
        'user': {
            'id': user_id,
            'name': name,
            'email': email,
            'role': 'admin',
            'tenantId': tenant['id'],
            'isOwner': True,
        },
        'message': 'Conta criada com sucesso. Trial de 14 dias iniciado.',
    }), 201


@app.route('/api/billing', methods=['GET'])
@require_auth
def billing_summary():
    """Resumo da assinatura do tenant logado."""
    tenant_id = g.tenant_id
    if not tenant_id:
        return jsonify({'error': 'Tenant não identificado'}), 400
    from billing import get_billing_summary
    return jsonify(get_billing_summary(tenant_id))


@app.route('/api/billing/plans', methods=['GET'])
def billing_plans():
    """Lista planos públicos (não precisa de auth)."""
    from billing import list_plans
    return jsonify({'plans': list_plans(active_only=True)})


@app.route('/api/billing/checkout', methods=['POST'])
@require_auth
def billing_checkout():
    """Cria Stripe Checkout Session para o plano escolhido."""
    data = request.get_json(silent=True) or {}
    plan_code = (data.get('planCode') or data.get('plan_code') or 'starter').strip()
    tenant_id = g.tenant_id
    if not tenant_id:
        return jsonify({'error': 'Tenant não identificado'}), 400

    from billing import create_checkout_session
    result = create_checkout_session(tenant_id, plan_code)
    if 'error' in result:
        return jsonify(result), 400
    return jsonify(result)


@app.route('/api/billing/portal', methods=['POST'])
@require_auth
def billing_portal():
    """Abre o Stripe Customer Portal."""
    tenant_id = g.tenant_id
    if not tenant_id:
        return jsonify({'error': 'Tenant não identificado'}), 400

    from billing import create_portal_session
    result = create_portal_session(tenant_id)
    if 'error' in result:
        return jsonify(result), 400
    return jsonify(result)


@app.route('/api/billing/webhook', methods=['POST'])
def billing_webhook():
    """Endpoint de webhook do Stripe (sem auth — validado por assinatura)."""
    payload = request.get_data()
    sig = request.headers.get('Stripe-Signature', '')
    from billing import handle_stripe_webhook
    result = handle_stripe_webhook(payload, sig)
    if 'error' in result:
        return jsonify(result), 400
    return jsonify(result)


@app.route('/api/health', methods=['GET'])
def health():
    """Health com indicação de versão SaaS, bcrypt e ambiente."""
    try:
        stats = get_stats()
        from billing import stripe_enabled
        from security import HAS_BCRYPT
        db_ok = True
        try:
            conn = get_connection()
            conn.execute('SELECT 1')
            conn.close()
        except Exception:
            db_ok = False
        return jsonify({
            'status': 'ok' if db_ok else 'degraded',
            'service': 'AutoGestão Serviços API',
            'version': APP_VERSION,
            'saas': True,
            'stripe_configured': stripe_enabled(),
            'bcrypt': HAS_BCRYPT,
            'database': {'ok': db_ok, 'tables': stats.get('tables', {})},
            'timestamp': datetime.utcnow().isoformat() + 'Z',
        }), 200 if db_ok else 503
    except Exception as e:
        return jsonify({'status': 'degraded', 'error': str(e)}), 500





@app.route('/api/platform/tenants/<tenant_id>/reset-admin-password', methods=['POST'])
@require_platform_admin
def platform_reset_admin_password(tenant_id):
    """Recupera acesso após restore que removeu senhas do backup."""
    from platform_admin import reset_tenant_admin_password
    data = request.get_json(silent=True) or {}
    new_password = (data.get('password') or 'admin').strip() or 'admin'
    result = reset_tenant_admin_password(tenant_id, new_password)
    if 'error' in result:
        return jsonify(result), 404
    return jsonify(result)

# -------------------- Backup completo --------------------

@app.route('/api/backup/json', methods=['GET'])
@require_auth
def backup_json():
    """
    Backup completo do tenant autenticado a partir do SQLite (todas as tabelas de negócio).
    Preferir este endpoint em vez do estado em memória do browser.
    """
    from flask import Response
    tenant_id = getattr(g, 'tenant_id', None)
    data = export_all_json(tenant_id)
    body = json.dumps(data, ensure_ascii=False, indent=2)
    fname = f"backup-autogestao-{tenant_id or 'local'}-{datetime.utcnow().strftime('%Y%m%d')}.json"
    return Response(
        body,
        mimetype='application/json; charset=utf-8',
        headers={
            'Content-Disposition': f'attachment; filename="{fname}"',
            'X-Backup-Counts': json.dumps(data.get('counts') or {}),
        },
    )


@app.route('/api/backup/sqlite', methods=['GET'])
@require_platform_admin
def backup_sqlite():
    """Download do arquivo SQLite inteiro (somente super-admin da plataforma)."""
    from flask import send_file
    from db import DB_PATH
    if not os.path.isfile(DB_PATH):
        return jsonify({'error': 'Arquivo de banco não encontrado'}), 404
    return send_file(
        DB_PATH,
        as_attachment=True,
        download_name=f"autogestao-full-{datetime.utcnow().strftime('%Y%m%d-%H%M')}.db",
        mimetype='application/x-sqlite3',
    )


# -------------------- Platform super-admin --------------------

@app.route('/api/platform/login', methods=['POST'])
def platform_login():
    """Login do super-admin (gestão de tenants / assinaturas)."""
    from platform_admin import verify_platform_credentials, platform_user_payload
    data = request.get_json(silent=True) or {}
    email = (data.get('email') or '').strip().lower()
    password = data.get('password') or ''
    if not email or not password:
        return jsonify({'error': 'E-mail e senha são obrigatórios'}), 400
    if not verify_platform_credentials(email, password):
        return jsonify({'error': 'Credenciais da plataforma inválidas'}), 401
    user = platform_user_payload()
    token = create_token(user)
    return jsonify({
        'token': token,
        'user': user,
        'platform': True,
        'message': 'Acesso à consola da plataforma concedido',
    })


@app.route('/api/platform/me', methods=['GET'])
@require_platform_admin
def platform_me():
    return jsonify({'user': g.user, 'platform': True})


@app.route('/api/platform/stats', methods=['GET'])
@require_platform_admin
def platform_stats_route():
    from platform_admin import platform_stats
    return jsonify(platform_stats())


@app.route('/api/platform/tenants', methods=['GET'])
@require_platform_admin
def platform_list_tenants():
    from platform_admin import list_tenants
    status = (request.args.get('status') or '').strip()
    q = (request.args.get('q') or '').strip().lower()
    rows = list_tenants()
    if status:
        rows = [r for r in rows if (r.get('status') or '') == status]
    if q:
        rows = [
            r for r in rows
            if q in (r.get('name') or '').lower()
            or q in (r.get('email') or '').lower()
            or q in (r.get('document') or '').lower()
            or q in (r.get('slug') or '').lower()
        ]
    return jsonify({'tenants': rows, 'count': len(rows)})


@app.route('/api/platform/tenants/<tenant_id>', methods=['GET'])
@require_platform_admin
def platform_tenant_detail(tenant_id):
    from platform_admin import get_tenant_detail
    detail = get_tenant_detail(tenant_id)
    if not detail:
        return jsonify({'error': 'Tenant não encontrado'}), 404
    return jsonify(detail)


@app.route('/api/platform/tenants/<tenant_id>/status', methods=['PATCH', 'POST'])
@require_platform_admin
def platform_tenant_status(tenant_id):
    """Altera status: active | trial | past_due | cancelled | suspended"""
    from platform_admin import set_tenant_status
    data = request.get_json(silent=True) or {}
    status = (data.get('status') or '').strip()
    if not status:
        return jsonify({'error': 'Campo status é obrigatório'}), 400
    result = set_tenant_status(tenant_id, status)
    if 'error' in result:
        return jsonify(result), 400
    return jsonify(result)


@app.route('/api/platform/plans', methods=['GET'])
@require_platform_admin
def platform_plans():
    from platform_admin import list_plans_admin
    return jsonify({'plans': list_plans_admin()})


# -------------------- Static frontend --------------------

@app.route('/', defaults={'path': ''})
@app.route('/<path:path>')
def serve_frontend(path):
    if path.startswith('api/'):
        abort(404)
    if os.path.isdir(DIST_DIR) and os.path.exists(os.path.join(DIST_DIR, 'index.html')):
        file_path = os.path.join(DIST_DIR, path)
        if path and os.path.isfile(file_path):
            return send_from_directory(DIST_DIR, path)
        return send_from_directory(DIST_DIR, 'index.html')
    return (
        '<html><body style="font-family:system-ui;background:#0a0c10;color:#e5e5e5;padding:2rem">'
        '<h1>AutoGestão Serviços API</h1>'
        '<p>Frontend ainda não foi buildado (pasta <code>dist/</code> ausente).</p>'
        '<p>Execute <code>npm run build</code> e reconstrua a imagem Docker.</p>'
        '<p><a href="/api/health" style="color:#f59e0b">/api/health</a></p>'
        '</body></html>'
    ), 200


def create_app():
    # Carrega .env se existir (python-dotenv)
    try:
        from dotenv import load_dotenv
        env_path = os.path.join(BASE_DIR, '.env')
        if os.path.isfile(env_path):
            load_dotenv(env_path)
    except ImportError:
        pass

    os.makedirs(DATA_DIR, exist_ok=True)
    ensure_seed()
    logger.info('AutoGestão API %s iniciada (bcrypt=%s)', APP_VERSION, __import__('security').HAS_BCRYPT)
    return app


if __name__ == '__main__':
    create_app()
    port = int(os.environ.get('PORT', 3000))
    host = os.environ.get('HOST', '0.0.0.0')
    debug = os.environ.get('FLASK_DEBUG', '0') == '1'
    print(f'🚀 AutoGestão API {APP_VERSION} em http://{host}:{port}')
    app.run(host=host, port=port, debug=debug)
