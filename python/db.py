#!/usr/bin/env python3
"""
Módulo de Banco de Dados SQLite3 - AutoGestão de Serviços
Implementação de acordo com a especificação DB-API 2.0 (PEP 249).
https://docs.python.org/3/library/sqlite3.html
"""

import os
import sys
import json
import sqlite3
import datetime
from typing import Any, Dict, List, Optional, Tuple

BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA_DIR = os.path.join(BASE_DIR, 'data')
DB_PATH = os.path.join(DATA_DIR, 'autogestao.db')

def ensure_data_dir() -> None:
    if not os.path.exists(DATA_DIR):
        os.makedirs(DATA_DIR, exist_ok=True)

def get_connection(db_path: str = DB_PATH) -> sqlite3.Connection:
    """
    Retorna uma conexão ativa com o banco SQLite3 configurada com DB-API 2.0.
    Utiliza sqlite3.Row para acesso por chave ou índice e ativa PRAGMAs de segurança e performance.
    """
    ensure_data_dir()
    conn = sqlite3.connect(db_path)
    conn.row_factory = sqlite3.Row
    # Ativa integridade referencial de chaves estrangeiras e modo WAL para concorrência
    conn.execute("PRAGMA foreign_keys = ON;")
    conn.execute("PRAGMA journal_mode = WAL;")
    conn.execute("PRAGMA synchronous = NORMAL;")
    return conn

def _ensure_launch_assets_table(cursor):
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS launch_assets (
        id TEXT PRIMARY KEY,
        tag_id TEXT NOT NULL,
        tag_code TEXT,
        tag_name TEXT,
        client_id TEXT NOT NULL,
        client_name TEXT,
        asset_type TEXT NOT NULL,
        code TEXT NOT NULL,
        name TEXT NOT NULL,
        kind TEXT,
        diameter REAL,
        length REAL,
        height REAL,
        unit TEXT,
        notes TEXT,
        is_active INTEGER DEFAULT 1,
        created_at TEXT,
        updated_at TEXT
    );
    """)

def ensure_schema_upgrades(conn=None):
    """Adiciona colunas novas em bancos já existentes (ALTER TABLE seguro)."""
    close = False
    if conn is None:
        conn = get_connection()
        close = True
    cur = conn.cursor()
    upgrades = {
        'quotes': [
            ('number', 'TEXT'),
            ('purchase_order_number', 'TEXT'),
            ('requester_id', 'TEXT'),
            ('requester_name', 'TEXT'),
            ('requester_role', 'TEXT'),
            ('requester_phone', 'TEXT'),
            ('technical_proposal', 'TEXT'),
        ],
        'work_orders': [
            ('purchase_order_number', 'TEXT'),
        ],
    }
    for table, cols in upgrades.items():
        try:
            cur.execute(f'PRAGMA table_info({table})')
            existing = {row[1] for row in cur.fetchall()}
        except Exception:
            continue
        for col, typ in cols:
            if col not in existing:
                try:
                    cur.execute(f'ALTER TABLE {table} ADD COLUMN {col} {typ}')
                except Exception:
                    pass
    conn.commit()
    if close:
        conn.close()


def init_db(db_path: str = DB_PATH) -> None:
    """
    Inicializa o esquema relacional completo no SQLite3.
    Inclui tabelas SaaS (tenants, plans, subscriptions, billing_events).
    """
    conn = get_connection(db_path)
    cursor = conn.cursor()

    # ------------------------------------------------------------------
    # SaaS — Planos, Tenants, Assinaturas e Eventos de Billing
    # ------------------------------------------------------------------
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS plans (
        id TEXT PRIMARY KEY,
        code TEXT UNIQUE NOT NULL,
        name TEXT NOT NULL,
        description TEXT,
        price_cents INTEGER NOT NULL DEFAULT 0,
        currency TEXT DEFAULT 'BRL',
        interval TEXT DEFAULT 'month',
        max_users INTEGER DEFAULT 5,
        max_companies INTEGER DEFAULT 1,
        max_clients INTEGER DEFAULT 50,
        features TEXT,
        is_active INTEGER DEFAULT 1,
        sort_order INTEGER DEFAULT 0,
        created_at TEXT
    );
    """)

    cursor.execute("""
    CREATE TABLE IF NOT EXISTS tenants (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        slug TEXT UNIQUE,
        document TEXT,
        email TEXT,
        phone TEXT,
        status TEXT DEFAULT 'trial',
        trial_ends_at TEXT,
        plan_id TEXT,
        stripe_customer_id TEXT,
        created_at TEXT,
        updated_at TEXT
    );
    """)

    cursor.execute("""
    CREATE TABLE IF NOT EXISTS subscriptions (
        id TEXT PRIMARY KEY,
        tenant_id TEXT NOT NULL,
        plan_id TEXT,
        stripe_subscription_id TEXT,
        status TEXT DEFAULT 'trialing',
        current_period_start TEXT,
        current_period_end TEXT,
        cancel_at_period_end INTEGER DEFAULT 0,
        created_at TEXT,
        updated_at TEXT
    );
    """)

    cursor.execute("""
    CREATE TABLE IF NOT EXISTS billing_events (
        id TEXT PRIMARY KEY,
        tenant_id TEXT,
        event_type TEXT,
        stripe_event_id TEXT,
        payload TEXT,
        processed_at TEXT
    );
    """)

    # 1. Empresas & Filiais
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS companies (
        id TEXT PRIMARY KEY,
        tenant_id TEXT,
        name TEXT NOT NULL,
        legal_name TEXT,
        document TEXT,
        state_registration TEXT,
        municipal_registration TEXT,
        email TEXT,
        phone TEXT,
        whatsapp TEXT,
        address TEXT,
        neighborhood TEXT,
        city TEXT,
        state TEXT,
        zip_code TEXT,
        pix_key TEXT,
        logo_url TEXT,
        default_terms TEXT,
        default_validity_days INTEGER DEFAULT 15,
        is_default INTEGER DEFAULT 0,
        is_active INTEGER DEFAULT 1,
        created_at TEXT
    );
    """)

    # 2. Usuários do Sistema & Perfis (RBAC)
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS users (
        id TEXT PRIMARY KEY,
        tenant_id TEXT,
        name TEXT NOT NULL,
        email TEXT UNIQUE NOT NULL,
        password TEXT NOT NULL,
        phone TEXT,
        role TEXT NOT NULL, -- admin, manager, technician, finance, requester, operator
        status TEXT DEFAULT 'active',
        is_owner INTEGER DEFAULT 0,
        department TEXT,
        company_ids TEXT, -- JSON array
        client_ids TEXT,  -- JSON array
        client_id TEXT,
        client_requester_id TEXT,
        permissions TEXT, -- JSON object
        notes TEXT,
        created_at TEXT,
        last_login TEXT,
        tour_completed_at TEXT
    );
    """)

    # 3. Clientes (CRM)
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS clients (
        id TEXT PRIMARY KEY,
        tenant_id TEXT,
        name TEXT NOT NULL,
        trade_name TEXT,
        document TEXT,
        state_registration TEXT,
        email TEXT,
        phone TEXT,
        whatsapp TEXT,
        address TEXT,
        neighborhood TEXT,
        city TEXT,
        state TEXT,
        zip_code TEXT,
        contact_person TEXT,
        contact_role TEXT,
        segment TEXT,
        type TEXT DEFAULT 'corporate',
        company_id TEXT,
        assigned_user_id TEXT,
        requesters TEXT, -- JSON array
        created_at TEXT
    );
    """)

    # 4. Catálogo de Serviços
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS services (
        id TEXT PRIMARY KEY,
        code TEXT,
        name TEXT NOT NULL,
        category TEXT,
        item_type TEXT,
        description TEXT,
        unit TEXT DEFAULT 'un',
        unit_price REAL NOT NULL DEFAULT 0.0,
        unit_cost REAL NOT NULL DEFAULT 0.0,
        estimated_hours REAL DEFAULT 0.0,
        criterion_factor REAL DEFAULT 1.0,
        is_active INTEGER DEFAULT 1,
        created_at TEXT
    );
    """)



    # Migração: critério/fator no catálogo (bancos já existentes)
    try:
        cursor.execute("ALTER TABLE services ADD COLUMN criterion_factor REAL DEFAULT 1.0")
    except Exception:
        pass

    # 4b. Contratos com tabela de preços individual
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS contracts (
        id TEXT PRIMARY KEY,
        number TEXT,
        client_id TEXT,
        client_name TEXT,
        title TEXT NOT NULL,
        start_date TEXT,
        end_date TEXT,
        status TEXT DEFAULT 'active',
        company_id TEXT,
        notes TEXT,
        price_items TEXT,
        shift_id TEXT,
        shift_name TEXT,
        created_at TEXT,
        updated_at TEXT
    );
    """)

    cursor.execute("""
    CREATE TABLE IF NOT EXISTS shifts (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        entry_time TEXT,
        exit_time TEXT,
        break_minutes INTEGER DEFAULT 60,
        overtime_percent REAL DEFAULT 50,
        weekend_percent REAL DEFAULT 100,
        holiday_percent REAL DEFAULT 100,
        night_percent REAL DEFAULT 20,
        night_start TEXT DEFAULT '22:00',
        night_end TEXT DEFAULT '05:00',
        is_active INTEGER DEFAULT 1,
        notes TEXT,
        tenant_id TEXT,
        created_at TEXT,
        updated_at TEXT
    );
    """)

    # migrate: contract shift + shifts table columns
    try:
        cursor.execute("ALTER TABLE contracts ADD COLUMN shift_id TEXT")
    except Exception:
        pass
    try:
        cursor.execute("ALTER TABLE contracts ADD COLUMN shift_name TEXT")
    except Exception:
        pass



    # 4c. Equipamentos / TAG / itens de planta
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS equipment_tags (
        id TEXT PRIMARY KEY,
        tag TEXT NOT NULL,
        name TEXT NOT NULL,
        kind TEXT DEFAULT 'outro',
        client_id TEXT,
        client_name TEXT,
        location TEXT,
        diameter REAL,
        length REAL,
        height REAL,
        unit TEXT,
        notes TEXT,
        company_id TEXT,
        is_active INTEGER DEFAULT 1,
        created_at TEXT,
        updated_at TEXT
    );
    """)

    # 4c2. Equipamentos / Itens / MO para lançamentos (vários por TAG do cliente)
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS launch_assets (
        id TEXT PRIMARY KEY,
        tag_id TEXT NOT NULL,
        tag_code TEXT,
        tag_name TEXT,
        client_id TEXT NOT NULL,
        client_name TEXT,
        asset_type TEXT NOT NULL,
        code TEXT NOT NULL,
        name TEXT NOT NULL,
        kind TEXT,
        diameter REAL,
        length REAL,
        height REAL,
        unit TEXT,
        notes TEXT,
        is_active INTEGER DEFAULT 1,
        created_at TEXT,
        updated_at TEXT
    );
    """)


    # 4d. Membros da equipe / funcionários
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS team_members (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        role TEXT,
        service_id TEXT,
        service_name TEXT,
        code TEXT,
        document TEXT,
        phone TEXT,
        company_id TEXT,
        is_active INTEGER DEFAULT 1,
        notes TEXT,
        created_at TEXT
    );
    """)

    # 5. Orçamentos & Propostas Comerciais
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS quotes (
        id TEXT PRIMARY KEY,
        number TEXT,
        client_id TEXT NOT NULL,
        client_name TEXT NOT NULL,
        client_document TEXT,
        client_phone TEXT,
        client_address TEXT,
        title TEXT NOT NULL,
        status TEXT DEFAULT 'draft', -- draft, sent, approved, rejected, converted
        issue_date TEXT,
        valid_until TEXT,
        items TEXT, -- JSON array
        materials TEXT, -- JSON array
        discount REAL DEFAULT 0.0,
        total_amount REAL DEFAULT 0.0,
        total_cost REAL DEFAULT 0.0,
        estimated_profit REAL DEFAULT 0.0,
        payment_terms TEXT,
        warranty_terms TEXT,
        execution_days INTEGER DEFAULT 5,
        notes TEXT,
        contract_number TEXT,
        project_name TEXT,
        project_code TEXT,
        purchase_order_number TEXT,
        company_id TEXT,
        requester_id TEXT,
        requester_name TEXT,
        requester_role TEXT,
        requester_phone TEXT,
        technical_proposal TEXT,
        client_signature TEXT,
        converted_work_order_id TEXT,
        created_at TEXT
    );
    """)

    # 6. Ordens de Serviço (OS)
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS work_orders (
        id TEXT PRIMARY KEY,
        number TEXT,
        quote_id TEXT,
        client_id TEXT NOT NULL,
        client_name TEXT NOT NULL,
        client_phone TEXT,
        client_document TEXT,
        title TEXT NOT NULL,
        technician TEXT NOT NULL,
        priority TEXT DEFAULT 'medium', -- low, medium, high, urgent
        status TEXT DEFAULT 'pending', -- pending, in_progress, waiting_materials, completed, cancelled
        start_date TEXT,
        expected_end_date TEXT,
        completion_date TEXT,
        location TEXT,
        contract_number TEXT,
        project_name TEXT,
        project_code TEXT,
        company_id TEXT,
        requester_id TEXT,
        requester_name TEXT,
        requester_role TEXT,
        requester_phone TEXT,
        items TEXT, -- JSON array
        materials TEXT, -- JSON array
        checklist TEXT, -- JSON array
        service_notes TEXT,
        total_price REAL DEFAULT 0.0,
        total_cost REAL DEFAULT 0.0,
        payment_status TEXT DEFAULT 'unpaid',
        history TEXT, -- JSON array
        created_at TEXT
    );
    """)

    # 7. Diários de Obra / Serviço (RDO)
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS daily_reports (
        id TEXT PRIMARY KEY,
        work_order_id TEXT NOT NULL,
        work_order_title TEXT,
        client_id TEXT NOT NULL,
        client_name TEXT NOT NULL,
        date TEXT NOT NULL,
        report_number INTEGER DEFAULT 1,
        weather_morning TEXT DEFAULT 'claro',
        weather_afternoon TEXT DEFAULT 'claro',
        site_condition TEXT DEFAULT 'praticavel',
        team TEXT, -- JSON array
        equipment_used TEXT, -- JSON array
        activities_performed TEXT,
        delays_or_blockers TEXT,
        safety_dds TEXT,
        photos TEXT, -- JSON array com base64/url e legenda
        contractor_name TEXT,
        contractor_signature TEXT,
        client_inspector_name TEXT,
        requester_id TEXT,
        requester_role TEXT,
        client_signature TEXT,
        status TEXT DEFAULT 'draft',
        created_at TEXT
    );
    """)

    # 8. Demonstrativos de Horas Trabalhadas (DHT / TimeSheets)
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS time_sheets (
        id TEXT PRIMARY KEY,
        work_order_id TEXT NOT NULL,
        work_order_title TEXT,
        client_id TEXT NOT NULL,
        client_name TEXT NOT NULL,
        period_start TEXT,
        period_end TEXT,
        title TEXT NOT NULL,
        items TEXT, -- JSON array
        total_normal_hours REAL DEFAULT 0.0,
        total_extra50_hours REAL DEFAULT 0.0,
        total_extra100_hours REAL DEFAULT 0.0,
        total_hours REAL DEFAULT 0.0,
        total_billed_amount REAL DEFAULT 0.0,
        status TEXT DEFAULT 'draft',
        notes TEXT,
        client_approver_name TEXT,
        client_approver_role TEXT,
        requester_id TEXT,
        client_approval_signature TEXT,
        contractor_signature TEXT,
        created_at TEXT
    );
    """)

    # 9. Boletins de Medição de Serviço (BM)
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS measurement_bulletins (
        id TEXT PRIMARY KEY,
        bulletin_number INTEGER DEFAULT 1,
        work_order_id TEXT NOT NULL,
        work_order_title TEXT,
        client_id TEXT NOT NULL,
        client_name TEXT NOT NULL,
        contract_ref TEXT,
        period_start TEXT,
        period_end TEXT,
        title TEXT NOT NULL,
        items TEXT, -- JSON array
        subtotal_current_period REAL DEFAULT 0.0,
        retention_percent REAL DEFAULT 0.0,
        retention_amount REAL DEFAULT 0.0,
        tax_retention_percent REAL DEFAULT 0.0,
        tax_retention_amount REAL DEFAULT 0.0,
        net_amount_to_invoice REAL DEFAULT 0.0,
        status TEXT DEFAULT 'draft',
        notes TEXT,
        fiscal_inspector_name TEXT,
        fiscal_inspector_role TEXT,
        requester_id TEXT,
        fiscal_approval_signature TEXT,
        contractor_signature TEXT,
        created_at TEXT
    );
    """)

    # 10. Lançamentos Financeiros (DRE / Fluxo de Caixa)
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS transactions (
        id TEXT PRIMARY KEY,
        type TEXT NOT NULL, -- income, expense
        description TEXT NOT NULL,
        amount REAL NOT NULL DEFAULT 0.0,
        category TEXT,
        date TEXT NOT NULL,
        status TEXT DEFAULT 'pending', -- pending, paid
        payment_method TEXT,
        client_id TEXT,
        client_name TEXT,
        related_work_order_id TEXT,
        created_at TEXT
    );
    """)

    # Índices para performance em buscas locais
    cursor.execute("CREATE INDEX IF NOT EXISTS idx_wo_client ON work_orders(client_id);")
    cursor.execute("CREATE INDEX IF NOT EXISTS idx_wo_status ON work_orders(status);")
    cursor.execute("CREATE INDEX IF NOT EXISTS idx_rdo_wo ON daily_reports(work_order_id);")
    cursor.execute("CREATE INDEX IF NOT EXISTS idx_dht_wo ON time_sheets(work_order_id);")
    cursor.execute("CREATE INDEX IF NOT EXISTS idx_bm_wo ON measurement_bulletins(work_order_id);")
    cursor.execute("CREATE INDEX IF NOT EXISTS idx_trans_date ON transactions(date);")

    ensure_schema_upgrades(conn)
    conn.commit()
    conn.close()

def get_stats() -> Dict[str, Any]:
    """
    Retorna metadados e estatísticas do banco de dados SQLite3.
    """
    init_db()
    conn = get_connection()
    cursor = conn.cursor()

    tables = [
        'companies', 'users', 'clients', 'services', 'contracts', 'shifts', 'equipment_tags', 'launch_assets', 'team_members', 'quotes',
        'work_orders', 'daily_reports', 'time_sheets', 'measurement_bulletins', 'transactions'
    ]

    counts = {}
    for tbl in tables:
        try:
            cursor.execute(f"SELECT COUNT(*) FROM {tbl}")
            counts[tbl] = cursor.fetchone()[0]
        except Exception:
            counts[tbl] = 0

    cursor.execute("SELECT sqlite_version()")
    sqlite_ver = cursor.fetchone()[0]

    db_size = 0
    if os.path.exists(DB_PATH):
        db_size = os.path.getsize(DB_PATH)

    cursor.execute("PRAGMA integrity_check")
    integrity = cursor.fetchone()[0]

    conn.close()

    return {
        "databasePath": DB_PATH,
        "sqliteVersion": sqlite_ver,
        "pythonVersion": sys.version.split()[0],
        "fileSizeBytes": db_size,
        "fileSizeFormatted": f"{db_size / 1024:.2f} KB" if db_size < 1048576 else f"{db_size / 1048576:.2f} MB",
        "integrityCheck": integrity,
        "tables": counts,
        "totalRecords": sum(counts.values()),
        "lastModified": datetime.datetime.fromtimestamp(os.path.getmtime(DB_PATH)).isoformat() if os.path.exists(DB_PATH) else None
    }

def get_all_tables_info() -> List[Dict[str, Any]]:
    """
    Retorna informações completas de estrutura e schema para todas as tabelas.
    """
    init_db()
    conn = get_connection()
    cursor = conn.cursor()

    cursor.execute("SELECT name, sql FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' ORDER BY name")
    tables_meta = cursor.fetchall()

    result = []
    for row in tables_meta:
        table_name = row['name']
        sql = row['sql']

        cursor.execute(f"PRAGMA table_info({table_name})")
        columns = [
            {
                "cid": col['cid'],
                "name": col['name'],
                "type": col['type'],
                "notnull": bool(col['notnull']),
                "dflt_value": col['dflt_value'],
                "pk": bool(col['pk'])
            }
            for col in cursor.fetchall()
        ]

        cursor.execute(f"SELECT COUNT(*) FROM {table_name}")
        row_count = cursor.fetchone()[0]

        result.append({
            "name": table_name,
            "rowCount": row_count,
            "sql": sql,
            "columns": columns
        })

    conn.close()
    return result

def run_query(sql: str, params: Optional[List[Any]] = None) -> Dict[str, Any]:
    """
    Executa uma instrução SQL arbitrária usando o cursor DB-API 2.0.
    """
    init_db()
    start_time = datetime.datetime.now()
    conn = get_connection()
    cursor = conn.cursor()

    try:
        if params:
            cursor.execute(sql, params)
        else:
            cursor.execute(sql)

        elapsed_ms = (datetime.datetime.now() - start_time).total_seconds() * 1000.0

        if cursor.description:
            columns = [col[0] for col in cursor.description]
            raw_rows = cursor.fetchall()
            rows = []
            for r in raw_rows:
                row_dict = {}
                for idx, col in enumerate(columns):
                    val = r[idx]
                    row_dict[col] = val
                rows.append(row_dict)

            conn.commit()
            conn.close()
            return {
                "success": True,
                "columns": columns,
                "rows": rows,
                "rowCount": len(rows),
                "elapsedMs": round(elapsed_ms, 2)
            }
        else:
            conn.commit()
            changes = conn.total_changes
            conn.close()
            return {
                "success": True,
                "columns": [],
                "rows": [],
                "rowCount": cursor.rowcount,
                "changes": changes,
                "elapsedMs": round(elapsed_ms, 2),
                "message": f"Comando executado com sucesso. {cursor.rowcount} linhas afetadas."
            }
    except Exception as e:
        conn.close()
        return {
            "success": False,
            "error": str(e),
            "columns": [],
            "rows": [],
            "rowCount": 0
        }

if __name__ == '__main__':
    ensure_data_dir()
    init_db()
    print("Banco de dados SQLite3 inicializado com sucesso em:", DB_PATH)
    print(json.dumps(get_stats(), indent=2))


def ensure_extra_columns():
    """Garante colunas novas em tabelas existentes (idempotente)."""
    conn = get_connection()
    cur = conn.cursor()

    def add_cols(table, cols):
        try:
            existing = {r[1] for r in cur.execute(f"PRAGMA table_info({table})").fetchall()}
        except Exception:
            return
        for col, typ in cols:
            if col not in existing:
                try:
                    cur.execute(f"ALTER TABLE {table} ADD COLUMN {col} {typ}")
                except Exception:
                    pass

    try:
        add_cols('services', [
            ('item_type', 'TEXT'),
            ('technical_spec', 'TEXT'),
            ('application_method', 'TEXT'),
            ('thickness', 'TEXT'),
            ('density', 'TEXT'),
            ('operating_temp', 'TEXT'),
            ('finish', 'TEXT'),
            ('norms', 'TEXT'),
            ('technical_notes', 'TEXT'),
            ('description', 'TEXT'),
            ('criterion_factor', 'REAL'),
        ])
        add_cols('companies', [
            ('default_payment_terms', 'TEXT'),
            ('default_warranty_terms', 'TEXT'),
            ('default_tech_methodology', 'TEXT'),
            ('default_tech_materials', 'TEXT'),
            ('default_tech_equipment', 'TEXT'),
            ('default_tech_premises', 'TEXT'),
            ('default_tech_exclusions', 'TEXT'),
            ('default_tech_team', 'TEXT'),
            ('default_tech_schedule', 'TEXT'),
            ('default_tech_quality', 'TEXT'),
            ('default_tech_safety', 'TEXT'),
            ('settings_json', 'TEXT'),
        ])
        add_cols('quotes', [
            ('number', 'TEXT'),
            ('purchase_order_number', 'TEXT'),
            ('requester_id', 'TEXT'),
            ('requester_name', 'TEXT'),
            ('requester_role', 'TEXT'),
            ('requester_phone', 'TEXT'),
            ('technical_proposal', 'TEXT'),
            ('payment_terms', 'TEXT'),
            ('warranty_terms', 'TEXT'),
        ])
        add_cols('work_orders', [
            ('number', 'TEXT'),
            ('purchase_order_number', 'TEXT'),
        ])
        try:
            cur.execute(
                "UPDATE work_orders SET number = id WHERE number IS NULL OR trim(number) = ''"
            )
        except Exception:
            pass
        conn.commit()
    finally:
        conn.close()


def ensure_saas_schema(conn=None):
    """
    Garante tabelas SaaS e adiciona tenant_id + is_owner em bancos já existentes.
    Seguro para rodar múltiplas vezes (ALTER TABLE IF NOT EXISTS via try/except).
    """
    close = False
    if conn is None:
        conn = get_connection()
        close = True
    cur = conn.cursor()

    # Tabelas SaaS
    cur.execute("""
    CREATE TABLE IF NOT EXISTS plans (
        id TEXT PRIMARY KEY,
        code TEXT UNIQUE NOT NULL,
        name TEXT NOT NULL,
        description TEXT,
        price_cents INTEGER NOT NULL DEFAULT 0,
        currency TEXT DEFAULT 'BRL',
        interval TEXT DEFAULT 'month',
        max_users INTEGER DEFAULT 5,
        max_companies INTEGER DEFAULT 1,
        max_clients INTEGER DEFAULT 50,
        features TEXT,
        is_active INTEGER DEFAULT 1,
        sort_order INTEGER DEFAULT 0,
        created_at TEXT
    );
    """)
    cur.execute("""
    CREATE TABLE IF NOT EXISTS tenants (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        slug TEXT UNIQUE,
        document TEXT,
        email TEXT,
        phone TEXT,
        status TEXT DEFAULT 'trial',
        trial_ends_at TEXT,
        plan_id TEXT,
        stripe_customer_id TEXT,
        created_at TEXT,
        updated_at TEXT
    );
    """)
    cur.execute("""
    CREATE TABLE IF NOT EXISTS subscriptions (
        id TEXT PRIMARY KEY,
        tenant_id TEXT NOT NULL,
        plan_id TEXT,
        stripe_subscription_id TEXT,
        status TEXT DEFAULT 'trialing',
        current_period_start TEXT,
        current_period_end TEXT,
        cancel_at_period_end INTEGER DEFAULT 0,
        created_at TEXT,
        updated_at TEXT
    );
    """)
    cur.execute("""
    CREATE TABLE IF NOT EXISTS billing_events (
        id TEXT PRIMARY KEY,
        tenant_id TEXT,
        event_type TEXT,
        stripe_event_id TEXT,
        payload TEXT,
        processed_at TEXT
    );
    """)


    cur.execute("""
    CREATE TABLE IF NOT EXISTS shifts (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        entry_time TEXT,
        exit_time TEXT,
        break_minutes INTEGER DEFAULT 60,
        overtime_percent REAL DEFAULT 50,
        weekend_percent REAL DEFAULT 100,
        holiday_percent REAL DEFAULT 100,
        night_percent REAL DEFAULT 20,
        night_start TEXT DEFAULT '22:00',
        night_end TEXT DEFAULT '05:00',
        is_active INTEGER DEFAULT 1,
        notes TEXT,
        tenant_id TEXT,
        created_at TEXT,
        updated_at TEXT
    );
    """)
    try:
        cur.execute("ALTER TABLE contracts ADD COLUMN shift_id TEXT")
    except Exception:
        pass
    try:
        cur.execute("ALTER TABLE contracts ADD COLUMN shift_name TEXT")
    except Exception:
        pass

    # Colunas tenant_id + soft-delete nas tabelas de negócio
    tenant_tables = [
        'users', 'companies', 'clients', 'services', 'contracts', 'shifts',
        'equipment_tags', 'launch_assets', 'team_members', 'quotes',
        'work_orders', 'daily_reports', 'time_sheets',
        'measurement_bulletins', 'transactions',
    ]
    for table in tenant_tables:
        try:
            cur.execute(f"PRAGMA table_info({table})")
            existing = {row[1] for row in cur.fetchall()}
            if not existing:
                continue
            if 'tenant_id' not in existing:
                cur.execute(f"ALTER TABLE {table} ADD COLUMN tenant_id TEXT")
            if 'deleted_at' not in existing:
                cur.execute(f"ALTER TABLE {table} ADD COLUMN deleted_at TEXT")
            if table == 'users' and 'is_owner' not in existing:
                cur.execute("ALTER TABLE users ADD COLUMN is_owner INTEGER DEFAULT 0")
            if table == 'users' and 'tour_completed_at' not in existing:
                cur.execute("ALTER TABLE users ADD COLUMN tour_completed_at TEXT")
            if table == 'work_orders' and 'number' not in existing:
                cur.execute("ALTER TABLE work_orders ADD COLUMN number TEXT")
        except Exception:
            pass

    # Índices úteis
    try:
        cur.execute("CREATE INDEX IF NOT EXISTS idx_users_tenant ON users(tenant_id)")
        cur.execute("CREATE INDEX IF NOT EXISTS idx_clients_tenant ON clients(tenant_id)")
        cur.execute("CREATE INDEX IF NOT EXISTS idx_work_orders_tenant ON work_orders(tenant_id)")
        cur.execute("CREATE INDEX IF NOT EXISTS idx_subscriptions_tenant ON subscriptions(tenant_id)")
        cur.execute("CREATE INDEX IF NOT EXISTS idx_users_email ON users(email)")
    except Exception:
        pass

    conn.commit()
    if close:
        conn.close()



def ensure_work_order_number_column():
    """Garante coluna number (Nº da OS editável) em work_orders e preenche legados."""
    conn = get_connection()
    cur = conn.cursor()
    try:
        cols = {r[1] for r in cur.execute("PRAGMA table_info(work_orders)").fetchall()}
        if 'number' not in cols:
            cur.execute('ALTER TABLE work_orders ADD COLUMN number TEXT')
        cur.execute(
            "UPDATE work_orders SET number = id WHERE number IS NULL OR trim(number) = ''"
        )
        conn.commit()
    except Exception:
        pass
    finally:
        conn.close()

def migrate_existing_to_default_tenant():
    """
    Migra dados de uma instalação single-tenant antiga para um tenant 'default'.
    Só cria o tenant se ainda não existir nenhum.
    """
    from datetime import datetime, timedelta
    conn = get_connection()
    cur = conn.cursor()
    cur.execute("SELECT COUNT(*) AS c FROM tenants")
    if cur.fetchone()["c"] > 0:
        conn.close()
        return None  # já tem tenants

    tenant_id = "tenant_default"
    now = datetime.utcnow().isoformat() + "Z"
    trial_ends = (datetime.utcnow() + timedelta(days=3650)).isoformat() + "Z"  # 10 anos

    cur.execute(
        """
        INSERT INTO tenants
        (id, name, slug, document, email, phone, status, trial_ends_at,
         plan_id, stripe_customer_id, created_at, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, 'active', ?, NULL, NULL, ?, ?)
        """,
        (tenant_id, "Empresa Padrão", "default", "", "admin@local", "",
         trial_ends, now, now),
    )

    # Atribui tenant_id a todos os registros existentes que ainda estão NULL
    tables = [
        'users', 'companies', 'clients', 'services', 'contracts',
        'equipment_tags', 'launch_assets', 'team_members', 'quotes',
        'work_orders', 'daily_reports', 'time_sheets',
        'measurement_bulletins', 'transactions',
    ]
    for table in tables:
        try:
            cur.execute(f"UPDATE {table} SET tenant_id = ? WHERE tenant_id IS NULL", (tenant_id,))
        except Exception:
            pass

    # Marca o primeiro admin como owner
    try:
        cur.execute(
            "UPDATE users SET is_owner = 1 WHERE role = 'admin' AND (is_owner IS NULL OR is_owner = 0)"
        )
    except Exception:
        pass

    conn.commit()
    conn.close()
    return tenant_id

