#!/usr/bin/env python3
"""
Bridge CLI entre Node.js / Express e Python SQLite3 DB-API 2.0
"""

import sys
import json
from datetime import datetime
import os

from db import (
    get_connection,
    init_db,
    get_stats,
    get_all_tables_info,
    run_query,
    DB_PATH,
    ensure_schema_upgrades,
)


TENANT_TABLES = (
    'companies', 'users', 'clients', 'services', 'contracts',
    'equipment_tags', 'launch_assets', 'team_members', 'quotes',
    'work_orders', 'daily_reports', 'time_sheets',
    'measurement_bulletins', 'transactions',
)


def _delete_replace_scope(
    cursor,
    table: str,
    incoming_ids: list,
    tenant_id: str | None,
    replace_missing: bool = True,
):
    """
    Remove registros que serão substituídos pelo backup (restore completo).
    Se replace_missing=False (save parcial de 1 entidade), NÃO apaga nada.
    """
    if not replace_missing:
        return
    if tenant_id:
        if incoming_ids:
            placeholders = ','.join('?' for _ in incoming_ids)
            cursor.execute(
                f"""DELETE FROM {table}
                    WHERE tenant_id = ?
                      AND id NOT IN ({placeholders})""",
                [tenant_id, *incoming_ids],
            )
        else:
            cursor.execute(f"DELETE FROM {table} WHERE tenant_id = ?", (tenant_id,))
    else:
        if incoming_ids:
            placeholders = ','.join('?' for _ in incoming_ids)
            cursor.execute(
                f"DELETE FROM {table} WHERE id NOT IN ({placeholders})",
                incoming_ids,
            )
        else:
            cursor.execute(f"DELETE FROM {table}")


def _stamp_tenant(cursor, table: str, ids: list, tenant_id: str | None):
    """Carimba tenant_id nos registros recém-importados."""
    if not tenant_id or not ids:
        return
    placeholders = ','.join('?' for _ in ids)
    try:
        cursor.execute(
            f"UPDATE {table} SET tenant_id = ? WHERE id IN ({placeholders})",
            [tenant_id, *ids],
        )
    except Exception:
        pass


def _resolve_user_email(cursor, email: str, user_id: str, tenant_id: str | None) -> str:
    """
    Evita violação de UNIQUE(email) entre tenants.
    Se o e-mail já pertence a outro usuário/tenant, sufixa com +tenant.
    """
    if not email:
        return email
    cursor.execute("SELECT id, tenant_id FROM users WHERE lower(email) = lower(?)", (email,))
    row = cursor.fetchone()
    if not row:
        return email
    existing_id = row[0] if not hasattr(row, 'keys') else row['id']
    existing_tenant = row[1] if not hasattr(row, 'keys') else row['tenant_id']
    if existing_id == user_id:
        return email
    if tenant_id and existing_tenant == tenant_id:
        # mesmo tenant, outro id — deixa o REPLACE cuidar (mesmo e-mail no payload)
        return email
    # conflito com outro tenant ou usuário global
    local, _, domain = email.partition('@')
    if domain:
        safe = f"{local}+{ (tenant_id or 'import')[:8] }@{domain}"
    else:
        safe = f"{email}+{(tenant_id or 'import')[:8]}"
    return safe



def _safe_float(val):
    if val is None or val == "":
        return None
    try:
        return float(val)
    except (TypeError, ValueError):
        return None


def normalize_backup_payload(data: dict) -> dict:
    """
    Normaliza chaves de backups antigos (v2) e aliases para o formato atual.
    Garante que contracts e equipmentTags sejam encontrados.
    """
    if not isinstance(data, dict):
        return {}
    out = dict(data)

    # --- aliases de coleções ---
    alias_map = {
        "contracts": ["contracts", "contractList", "contract_list", "contratos"],
        "equipmentTags": [
            "equipmentTags", "equipment_tags", "equipmentTag", "tags",
            "equipments", "equipment", "plantTags", "plant_tags",
        ],
        "launchAssets": ["launchAssets", "launch_assets", "launchAsset"],
        "teamMembers": ["teamMembers", "team_members", "team", "employees"],
        "workOrders": ["workOrders", "work_orders", "orders", "ordens"],
        "dailyReports": ["dailyReports", "daily_reports", "rdos", "rdo"],
        "timeSheets": ["timeSheets", "time_sheets", "dht"],
        "measurementBulletins": [
            "measurementBulletins", "measurement_bulletins", "bulletins", "boletins",
        ],
        "quotes": ["quotes", "proposals", "orcamentos", "orçamentos"],
        "transactions": ["transactions", "financial", "financeiro"],
        "services": ["services", "catalog", "catalogo"],
        "clients": ["clients", "customers", "clientes"],
        "companies": ["companies", "companyList"],
        "users": ["users", "userList"],
    }
    for canonical, aliases in alias_map.items():
        if canonical in out and out[canonical] is not None:
            continue
        for a in aliases:
            if a in out and out[a] is not None:
                out[canonical] = out[a]
                break

    # company singular → companies
    if not out.get("companies") and out.get("company"):
        out["companies"] = [out["company"]]

    # Normaliza campos de cada TAG (code → tag)
    tags = out.get("equipmentTags")
    if isinstance(tags, list):
        normalized = []
        for e in tags:
            if not isinstance(e, dict):
                continue
            row = dict(e)
            tag_val = (row.get("tag") or row.get("code") or row.get("tagCode") or row.get("tag_code") or "").strip()
            if not tag_val and row.get("id"):
                tag_val = str(row.get("id"))
            row["tag"] = tag_val
            if not row.get("name"):
                row["name"] = tag_val or row.get("description") or "Equipamento"
            # camelCase ids
            if not row.get("clientId") and row.get("client_id"):
                row["clientId"] = row["client_id"]
            if not row.get("clientName") and row.get("client_name"):
                row["clientName"] = row["client_name"]
            if not row.get("companyId") and row.get("company_id"):
                row["companyId"] = row["company_id"]
            normalized.append(row)
        out["equipmentTags"] = normalized

    # Contracts: garantir title
    contracts = out.get("contracts")
    if isinstance(contracts, list):
        fixed = []
        for c in contracts:
            if not isinstance(c, dict):
                continue
            row = dict(c)
            if not row.get("title"):
                row["title"] = row.get("name") or row.get("number") or row.get("contractNumber") or "Contrato"
            if not row.get("number") and row.get("contractNumber"):
                row["number"] = row["contractNumber"]
            fixed.append(row)
        out["contracts"] = fixed

    return out


def sync_from_json(data: dict, tenant_id: str | None = None, replace_missing: bool = True) -> dict:
    """
    Importa um payload JSON para o SQLite3.

    tenant_id:
      - informado (SaaS): operações isoladas nesse tenant; carimba tenant_id.
      - None (seed/CLI legado): comportamento global da v2.
    replace_missing:
      - True (default): restore completo — apaga registros do tenant que não vieram no payload.
      - False: save parcial (POST de uma entidade) — só UPSERT, não apaga os demais.
    """
    init_db()
    try:
        ensure_schema_upgrades()
    except Exception:
        pass
    try:
        from db import ensure_extra_columns, ensure_saas_schema
        ensure_extra_columns()
        ensure_saas_schema()
    except Exception:
        try:
            from db import ensure_extra_columns
            ensure_extra_columns()
        except Exception:
            pass
    conn = get_connection()
    cursor = conn.cursor()

    # tenant_id pode vir no payload (backup novo) se não foi passado explicitamente
    if not tenant_id:
        tenant_id = data.get('tenantId') or data.get('tenant_id') or None

    data = normalize_backup_payload(data or {})

    try:
        # 1. Companies
        if 'companies' in data or 'company' in data:
            companies = data.get('companies', [])
            if not companies and data.get('company'):
                companies = [data.get('company')]
            incoming_ids = [c.get('id') for c in companies if c.get('id')]
            _delete_replace_scope(cursor, 'companies', incoming_ids, tenant_id, replace_missing)

            for c in companies:
                cursor.execute("""
                INSERT OR REPLACE INTO companies (
                    id, name, legal_name, document, state_registration, municipal_registration,
                    email, phone, whatsapp, address, neighborhood, city, state, zip_code,
                    pix_key, logo_url, default_terms, default_validity_days, is_default, is_active, created_at
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """, (
                    c.get('id', 'emp_01'),
                    c.get('name', 'Empresa'),
                    c.get('legalName', ''),
                    c.get('document', ''),
                    c.get('stateRegistration', ''),
                    c.get('municipalRegistration', ''),
                    c.get('email', ''),
                    c.get('phone', ''),
                    c.get('whatsapp', ''),
                    c.get('address', ''),
                    c.get('neighborhood', ''),
                    c.get('city', ''),
                    c.get('state', ''),
                    c.get('zipCode', ''),
                    c.get('pixKey', ''),
                    c.get('logoUrl', ''),
                    c.get('defaultTerms') or c.get('defaultWarrantyTerms') or '',
                    c.get('defaultValidityDays', 15),
                    1 if c.get('isDefault') else 0,
                    1 if c.get('isActive', True) else 0,
                    c.get('createdAt', '')
                ))
                # Colunas estendidas (padrão comercial/técnico da proposta)
                try:
                    cursor.execute(
                        """UPDATE companies SET
                            default_payment_terms = ?,
                            default_warranty_terms = ?,
                            default_tech_methodology = ?,
                            default_tech_materials = ?,
                            default_tech_equipment = ?,
                            default_tech_premises = ?,
                            default_tech_exclusions = ?,
                            default_tech_team = ?,
                            default_tech_schedule = ?,
                            default_tech_quality = ?,
                            default_tech_safety = ?
                        WHERE id = ?""",
                        (
                            c.get('defaultPaymentTerms') or '',
                            c.get('defaultWarrantyTerms') or c.get('defaultTerms') or '',
                            c.get('defaultTechMethodology') or '',
                            c.get('defaultTechMaterials') or '',
                            c.get('defaultTechEquipment') or '',
                            c.get('defaultTechPremises') or '',
                            c.get('defaultTechExclusions') or '',
                            c.get('defaultTechTeam') or '',
                            c.get('defaultTechSchedule') or '',
                            c.get('defaultTechQuality') or '',
                            c.get('defaultTechSafety') or '',
                            c.get('id', 'emp_01'),
                        ),
                    )
                except Exception:
                    pass

            _stamp_tenant(cursor, 'companies', incoming_ids, tenant_id)

        # 2. Users
        if 'users' in data:
            users_list = data.get('users', [])
            incoming_ids = [u.get('id') for u in users_list if u.get('id')]
            # Não apaga owners do tenant (evita lockout após restore de backup sem admin)
            if replace_missing:
                if tenant_id:
                    if incoming_ids:
                        placeholders = ','.join('?' for _ in incoming_ids)
                        cursor.execute(
                            f"""DELETE FROM users
                                WHERE tenant_id = ?
                                  AND id NOT IN ({placeholders})
                                  AND IFNULL(is_owner, 0) = 0""",
                            [tenant_id, *incoming_ids],
                        )
                else:
                    _delete_replace_scope(cursor, 'users', incoming_ids, tenant_id, True)

            for u in users_list:
                uid = u.get('id')
                email = _resolve_user_email(cursor, u.get('email') or '', uid, tenant_id)

                # Senha: backup sem password NÃO apaga a senha atual.
                # Texto puro é hasheado com bcrypt; hashes ($2a$/$2b$) são preservados.
                from security import hash_password, is_hashed
                raw_pw = u.get('password')
                if raw_pw is None or str(raw_pw).strip() == '':
                    existing_pw = None
                    if uid:
                        cursor.execute('SELECT password FROM users WHERE id = ?', (uid,))
                        row = cursor.fetchone()
                        if row:
                            existing_pw = row[0] if not hasattr(row, 'keys') else row['password']
                    if not existing_pw and email:
                        cursor.execute(
                            'SELECT password FROM users WHERE lower(email) = lower(?) LIMIT 1',
                            (email,),
                        )
                        row = cursor.fetchone()
                        if row:
                            existing_pw = row[0] if not hasattr(row, 'keys') else row['password']
                    if existing_pw:
                        password = existing_pw
                    else:
                        role = (u.get('role') or 'operator').lower()
                        default_plain = {
                            'admin': 'admin',
                            'manager': 'gestor',
                            'technician': 'tec',
                            'finance': 'fin',
                        }.get(role, '123456')
                        try:
                            password = hash_password(default_plain)
                        except Exception:
                            password = default_plain
                else:
                    password = str(raw_pw)
                    if not is_hashed(password):
                        try:
                            password = hash_password(password)
                        except Exception:
                            pass

                cursor.execute("""
                INSERT OR REPLACE INTO users (
                    id, name, email, password, phone, role, status, department,
                    company_ids, client_ids, client_id, client_requester_id,
                    permissions, notes, created_at, last_login
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """, (
                    uid,
                    u.get('name'),
                    email,
                    password,
                    u.get('phone', ''),
                    u.get('role', 'operator'),
                    u.get('status', 'active'),
                    u.get('department', ''),
                    json.dumps(u.get('companyIds', [])),
                    json.dumps(u.get('clientIds', [])),
                    u.get('clientId', None),
                    u.get('clientRequesterId', None),
                    json.dumps(u.get('permissions', {})),
                    u.get('notes', ''),
                    u.get('createdAt', ''),
                    u.get('lastLogin', '')
                ))

            _stamp_tenant(cursor, 'users', incoming_ids, tenant_id)

        # 3. Clients
        if 'clients' in data:
            clients_list = data.get('clients', [])
            incoming_ids = [cli.get('id') for cli in clients_list if cli.get('id')]
            _delete_replace_scope(cursor, 'clients', incoming_ids, tenant_id, replace_missing)

            for cli in clients_list:
                cursor.execute("""
                INSERT OR REPLACE INTO clients (
                    id, name, trade_name, document, state_registration, email, phone, whatsapp,
                    address, neighborhood, city, state, zip_code, contact_person, contact_role,
                    segment, type, company_id, assigned_user_id, requesters, created_at
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """, (
                    cli.get('id'),
                    cli.get('name'),
                    cli.get('tradeName', ''),
                    cli.get('document', ''),
                    cli.get('stateRegistration', ''),
                    cli.get('email', ''),
                    cli.get('phone', ''),
                    cli.get('whatsapp', ''),
                    cli.get('address', ''),
                    cli.get('neighborhood', ''),
                    cli.get('city', ''),
                    cli.get('state', ''),
                    cli.get('zipCode', ''),
                    cli.get('contactPerson', ''),
                    cli.get('contactRole', ''),
                    cli.get('segment', ''),
                    cli.get('type', 'corporate'),
                    cli.get('companyId', ''),
                    cli.get('assignedUserId', ''),
                    json.dumps(cli.get('requesters', [])),
                    cli.get('createdAt', '')
                ))

            _stamp_tenant(cursor, 'clients', incoming_ids, tenant_id)

        # 4. Services
        if 'services' in data:
            services_list = data.get('services', [])
            incoming_ids = [s.get('id') for s in services_list if s.get('id')]
            _delete_replace_scope(cursor, 'services', incoming_ids, tenant_id, replace_missing)

            for s in services_list:
                cursor.execute("""
                INSERT OR REPLACE INTO services (
                    id, code, name, category, description, unit, unit_price, unit_cost, estimated_hours, criterion_factor, is_active, created_at
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """, (
                    s.get('id'),
                    s.get('code', ''),
                    s.get('name') or s.get('title') or '',
                    s.get('category', ''),
                    s.get('description', ''),
                    s.get('unit', 'un'),
                    float(s.get('unitPrice') or s.get('defaultPrice') or 0.0),
                    float(s.get('unitCost') or s.get('costPrice') or s.get('estimatedCost') or 0.0),
                    float(s.get('estimatedHours', 0.0) or 0.0),
                    float(s.get('criterionFactor') or s.get('criterion_factor') or 1.0),
                    1 if s.get('isActive', True) else 0,
                    s.get('createdAt', '')
                ))
                try:
                    cursor.execute(
                        """UPDATE services SET
                            item_type = ?,
                            technical_spec = ?,
                            application_method = ?,
                            thickness = ?,
                            density = ?,
                            operating_temp = ?,
                            finish = ?,
                            norms = ?,
                            technical_notes = ?,
                            description = COALESCE(?, description),
                            criterion_factor = COALESCE(?, criterion_factor)
                        WHERE id = ?""",
                        (
                            s.get("itemType") or s.get("item_type") or "",
                            s.get("technicalSpec") or "",
                            s.get("applicationMethod") or "",
                            s.get("thickness") or "",
                            s.get("density") or "",
                            s.get("operatingTemp") or "",
                            s.get("finish") or "",
                            s.get("norms") or "",
                            s.get("technicalNotes") or "",
                            s.get("description") or None,
                            s.get("criterionFactor") if s.get("criterionFactor") is not None else None,
                            s.get("id"),
                        ),
                    )
                except Exception:
                    try:
                        cursor.execute(
                            "UPDATE services SET item_type = ? WHERE id = ?",
                            (s.get("itemType") or s.get("item_type") or "", s.get("id")),
                        )
                    except Exception:
                        pass


            _stamp_tenant(cursor, 'services', incoming_ids, tenant_id)

        # 4b. Contracts (tabela de preços por contrato)
        if 'contracts' in data:
            contracts_list = data.get('contracts', [])
            incoming_ids = [c.get('id') for c in contracts_list if c.get('id')]
            _delete_replace_scope(cursor, 'contracts', incoming_ids, tenant_id, replace_missing)

            for c in contracts_list:
                price_items = c.get('priceItems') or c.get('price_items') or []
                if not isinstance(price_items, str):
                    price_items = json.dumps(price_items, ensure_ascii=False)
                cursor.execute("""
                INSERT OR REPLACE INTO contracts (
                    id, number, client_id, client_name, title, start_date, end_date,
                    status, company_id, notes, price_items, shift_id, shift_name, created_at, updated_at
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """, (
                    c.get('id'),
                    c.get('number') or c.get('contractNumber') or '',
                    c.get('clientId') or '',
                    c.get('clientName') or '',
                    c.get('title') or 'Contrato',
                    c.get('startDate') or '',
                    c.get('endDate') or '',
                    c.get('status') or 'active',
                    c.get('companyId') or '',
                    c.get('notes') or '',
                    price_items,
                    c.get('shiftId') or '',
                    c.get('shiftName') or '',
                    c.get('createdAt') or '',
                    c.get('updatedAt') or '',
                ))


            _stamp_tenant(cursor, 'contracts', incoming_ids, tenant_id)

        # 4b2. Shifts / Turnos
        if 'shifts' in data:
            shifts_list = data.get('shifts') or []
            if not isinstance(shifts_list, list):
                shifts_list = []
            incoming_ids = [s.get('id') for s in shifts_list if s.get('id')]
            _delete_replace_scope(cursor, 'shifts', incoming_ids, tenant_id, replace_missing)
            for s in shifts_list:
                cursor.execute("""
                INSERT OR REPLACE INTO shifts (
                    id, name, entry_time, exit_time, break_minutes,
                    overtime_percent, weekend_percent, holiday_percent, night_percent,
                    night_start, night_end, is_active, notes, tenant_id, created_at, updated_at
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """, (
                    s.get('id'),
                    s.get('name') or 'Turno',
                    s.get('entryTime') or '07:30',
                    s.get('exitTime') or '17:30',
                    int(s.get('breakMinutes') or 60),
                    float(s.get('overtimePercent') if s.get('overtimePercent') is not None else 50),
                    float(s.get('weekendPercent') if s.get('weekendPercent') is not None else 100),
                    float(s.get('holidayPercent') if s.get('holidayPercent') is not None else 100),
                    float(s.get('nightPercent') if s.get('nightPercent') is not None else 20),
                    s.get('nightStart') or '22:00',
                    s.get('nightEnd') or '05:00',
                    1 if s.get('isActive', True) else 0,
                    s.get('notes') or '',
                    tenant_id or s.get('tenantId') or '',
                    s.get('createdAt') or '',
                    s.get('updatedAt') or '',
                ))
            _stamp_tenant(cursor, 'shifts', incoming_ids, tenant_id)



        # 4c. Equipment tags
        if 'equipmentTags' in data or 'equipment_tags' in data:
            eq_list = data.get('equipmentTags') or data.get('equipment_tags') or []
            incoming_ids = [e.get('id') for e in eq_list if e.get('id')]
            _delete_replace_scope(cursor, 'equipment_tags', incoming_ids, tenant_id, replace_missing)

            for e in eq_list:
                cursor.execute("""
                INSERT OR REPLACE INTO equipment_tags (
                    id, tag, name, kind, client_id, client_name, location,
                    diameter, length, height, unit, notes, company_id, is_active, created_at, updated_at
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """, (
                    e.get('id'),
                    (e.get('tag') or e.get('code') or e.get('tagCode') or e.get('tag_code') or e.get('id') or '').strip() or 'TAG',
                    e.get('name') or e.get('tag') or e.get('code') or 'Equipamento',
                    e.get('kind') or 'outro',
                    e.get('clientId') or '',
                    e.get('clientName') or '',
                    e.get('location') or '',
                    _safe_float(e.get('diameter')),
                    _safe_float(e.get('length')),
                    _safe_float(e.get('height')),
                    e.get('unit') or '',
                    e.get('notes') or '',
                    e.get('companyId') or '',
                    1 if e.get('isActive', True) else 0,
                    e.get('createdAt') or '',
                    e.get('updatedAt') or '',
                ))


            _stamp_tenant(cursor, 'equipment_tags', incoming_ids, tenant_id)

        # 4c2. Launch assets (equip/item/MO sob TAG)
        if 'launchAssets' in data or 'launch_assets' in data:
            try:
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
            except Exception:
                pass
            la_list = data.get('launchAssets') or data.get('launch_assets') or []
            incoming_ids = [e.get('id') for e in la_list if e.get('id')]
            _delete_replace_scope(cursor, 'launch_assets', incoming_ids, tenant_id, replace_missing)
            for e in la_list:
                cursor.execute("""
                INSERT OR REPLACE INTO launch_assets (
                    id, tag_id, tag_code, tag_name, client_id, client_name, asset_type,
                    code, name, kind, diameter, length, height, unit, notes,
                    is_active, created_at, updated_at
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """, (
                    e.get('id'),
                    e.get('tagId') or e.get('tag_id') or '',
                    e.get('tagCode') or e.get('tag_code') or '',
                    e.get('tagName') or e.get('tag_name') or '',
                    e.get('clientId') or e.get('client_id') or '',
                    e.get('clientName') or e.get('client_name') or '',
                    e.get('assetType') or e.get('asset_type') or 'equipment',
                    e.get('code') or '',
                    e.get('name') or '',
                    e.get('kind') or '',
                    _safe_float(e.get('diameter')),
                    _safe_float(e.get('length')),
                    _safe_float(e.get('height')),
                    e.get('unit') or '',
                    e.get('notes') or '',
                    1 if e.get('isActive', True) else 0,
                    e.get('createdAt') or e.get('created_at') or '',
                    e.get('updatedAt') or e.get('updated_at') or '',
                ))

            _stamp_tenant(cursor, 'launch_assets', incoming_ids, tenant_id)

        # 4d. Team members
        if 'teamMembers' in data or 'team_members' in data:
            tm_list = data.get('teamMembers') or data.get('team_members') or []
            incoming_ids = [e.get('id') for e in tm_list if e.get('id')]
            _delete_replace_scope(cursor, 'team_members', incoming_ids, tenant_id, replace_missing)
            for e in tm_list:
                cursor.execute("""
                INSERT OR REPLACE INTO team_members (
                    id, name, role, service_id, service_name, code, document, phone,
                    company_id, is_active, notes, created_at
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """, (
                    e.get('id'),
                    e.get('name') or '',
                    e.get('role') or '',
                    e.get('serviceId') or '',
                    e.get('serviceName') or '',
                    e.get('code') or '',
                    e.get('document') or '',
                    e.get('phone') or '',
                    e.get('companyId') or '',
                    1 if e.get('isActive', True) else 0,
                    e.get('notes') or '',
                    e.get('createdAt') or '',
                ))

            _stamp_tenant(cursor, 'team_members', incoming_ids, tenant_id)

        # 5. Quotes
        if 'quotes' in data:
            quotes_list = data.get('quotes', [])
            incoming_ids = [q.get('id') for q in quotes_list if q.get('id')]
            _delete_replace_scope(cursor, 'quotes', incoming_ids, tenant_id, replace_missing)

            for q in quotes_list:
                cursor.execute("""
                INSERT OR REPLACE INTO quotes (
                    id, number, client_id, client_name, client_document, client_phone, client_address,
                    title, status, issue_date, valid_until, items, materials, discount,
                    total_amount, total_cost, estimated_profit, payment_terms, warranty_terms,
                    execution_days, notes, contract_number, project_name, project_code,
                    purchase_order_number, company_id,
                    requester_id, requester_name, requester_role, requester_phone,
                    technical_proposal, client_signature, converted_work_order_id, created_at
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """, (
                    q.get('id'),
                    q.get('number') or q.get('id', ''),
                    q.get('clientId'),
                    q.get('clientName'),
                    q.get('clientDocument', ''),
                    q.get('clientPhone', ''),
                    q.get('clientAddress', ''),
                    q.get('title'),
                    q.get('status', 'draft'),
                    q.get('issueDate', ''),
                    q.get('validUntil', ''),
                    json.dumps(q.get('items', [])),
                    json.dumps(q.get('materials', [])),
                    float(q.get('discount', 0.0) or 0.0),
                    float(q.get('totalAmount', 0.0) or 0.0),
                    float(q.get('totalCost', 0.0) or 0.0),
                    float(q.get('estimatedProfit', 0.0) or 0.0),
                    q.get('paymentTerms', ''),
                    q.get('warrantyTerms', ''),
                    int(q.get('executionDays', 5) or 5),
                    q.get('notes', ''),
                    q.get('contractNumber', ''),
                    q.get('projectName', ''),
                    q.get('projectCode', ''),
                    q.get('purchaseOrderNumber', ''),
                    q.get('companyId', ''),
                    q.get('requesterId') or q.get('requester_id') or '',
                    q.get('requesterName') or q.get('requester_name') or '',
                    q.get('requesterRole') or q.get('requester_role') or '',
                    q.get('requesterPhone') or q.get('requester_phone') or '',
                    json.dumps(q.get('technicalProposal') or {}),
                    q.get('clientSignature', ''),
                    q.get('convertedWorkOrderId', ''),
                    q.get('createdAt', '')
                ))
                # Reforço: solicitante + condições comerciais
                try:
                    cursor.execute(
                        """UPDATE quotes SET
                            requester_id = ?,
                            requester_name = ?,
                            requester_role = ?,
                            requester_phone = ?,
                            purchase_order_number = ?,
                            number = ?,
                            payment_terms = ?,
                            warranty_terms = ?,
                            technical_proposal = ?
                        WHERE id = ?""",
                        (
                            q.get('requesterId') or q.get('requester_id') or '',
                            q.get('requesterName') or q.get('requester_name') or '',
                            q.get('requesterRole') or q.get('requester_role') or '',
                            q.get('requesterPhone') or q.get('requester_phone') or '',
                            q.get('purchaseOrderNumber') or q.get('purchase_order_number') or '',
                            q.get('number') or q.get('id') or '',
                            q.get('paymentTerms') or '',
                            q.get('warrantyTerms') or '',
                            __import__('json').dumps(q.get('technicalProposal') or {}),
                            q.get('id'),
                        ),
                    )
                except Exception:
                    try:
                        cursor.execute(
                            """UPDATE quotes SET
                                requester_id = ?,
                                requester_name = ?,
                                requester_role = ?,
                                requester_phone = ?,
                                purchase_order_number = ?,
                                number = ?
                            WHERE id = ?""",
                            (
                                q.get('requesterId') or q.get('requester_id') or '',
                                q.get('requesterName') or q.get('requester_name') or '',
                                q.get('requesterRole') or q.get('requester_role') or '',
                                q.get('requesterPhone') or q.get('requester_phone') or '',
                                q.get('purchaseOrderNumber') or q.get('purchase_order_number') or '',
                                q.get('number') or q.get('id') or '',
                                q.get('id'),
                            ),
                        )
                    except Exception:
                        pass

            _stamp_tenant(cursor, 'quotes', incoming_ids, tenant_id)

        # 6. Work Orders
        if 'workOrders' in data:
            wos_list = data.get('workOrders', [])
            incoming_ids = [w.get('id') for w in wos_list if w.get('id')]
            _delete_replace_scope(cursor, 'work_orders', incoming_ids, tenant_id, replace_missing)

            for w in wos_list:
                # Garante coluna number
                try:
                    cursor.execute("ALTER TABLE work_orders ADD COLUMN number TEXT")
                except Exception:
                    pass
                os_number = (w.get('number') or w.get('osNumber') or w.get('id') or '').strip()
                cursor.execute("""
                INSERT OR REPLACE INTO work_orders (
                    id, number, quote_id, client_id, client_name, client_phone, client_document,
                    title, technician, priority, status, start_date, expected_end_date,
                    completion_date, location, contract_number, project_name, project_code,
                    company_id, requester_id, requester_name, requester_role, requester_phone,
                    items, materials, checklist, service_notes, total_price, total_cost,
                    payment_status, history, created_at
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """, (
                    w.get('id'),
                    os_number,
                    w.get('quoteId', ''),
                    w.get('clientId'),
                    w.get('clientName'),
                    w.get('clientPhone', ''),
                    w.get('clientDocument', ''),
                    w.get('title'),
                    w.get('technician', ''),
                    w.get('priority', 'medium'),
                    w.get('status', 'pending'),
                    w.get('startDate', ''),
                    w.get('expectedEndDate', ''),
                    w.get('completionDate', ''),
                    w.get('location', ''),
                    w.get('contractNumber', ''),
                    w.get('projectName', ''),
                    w.get('projectCode', ''),
                    w.get('companyId', ''),
                    w.get('requesterId', ''),
                    w.get('requesterName', ''),
                    w.get('requesterRole', ''),
                    w.get('requesterPhone', ''),
                    json.dumps(w.get('items', [])),
                    json.dumps(w.get('materials', [])),
                    json.dumps(w.get('checklist', [])),
                    w.get('serviceNotes', ''),
                    float(w.get('totalPrice', 0.0)),
                    float(w.get('totalCost', 0.0)),
                    w.get('paymentStatus', 'unpaid'),
                    json.dumps(w.get('history', [])),
                    w.get('createdAt', '')
                ))

            _stamp_tenant(cursor, 'work_orders', incoming_ids, tenant_id)

        # 7. Daily Reports (RDO)
        if 'dailyReports' in data:
            rdos_list = data.get('dailyReports', [])
            incoming_ids = [r.get('id') for r in rdos_list if r.get('id')]
            _delete_replace_scope(cursor, 'daily_reports', incoming_ids, tenant_id, replace_missing)

            for r in rdos_list:
                cursor.execute("""
                INSERT OR REPLACE INTO daily_reports (
                    id, work_order_id, work_order_title, client_id, client_name, date,
                    report_number, weather_morning, weather_afternoon, site_condition,
                    team, equipment_used, activities_performed, delays_or_blockers,
                    safety_dds, photos, contractor_name, contractor_signature,
                    client_inspector_name, requester_id, requester_role, client_signature,
                    status, created_at
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """, (
                    r.get('id'),
                    r.get('workOrderId'),
                    r.get('workOrderTitle', ''),
                    r.get('clientId'),
                    r.get('clientName'),
                    r.get('date', ''),
                    int(r.get('reportNumber', 1)),
                    r.get('weatherMorning', 'claro'),
                    r.get('weatherAfternoon', 'claro'),
                    r.get('siteCondition', 'praticavel'),
                    json.dumps(r.get('team', [])),
                    json.dumps(r.get('equipmentUsed', [])),
                    r.get('activitiesPerformed', ''),
                    r.get('delaysOrBlockers', ''),
                    r.get('safetyDDS', ''),
                    json.dumps(r.get('photos', [])),
                    r.get('contractorName', ''),
                    r.get('contractorSignature', ''),
                    r.get('clientInspectorName', ''),
                    r.get('requesterId', ''),
                    r.get('requesterRole', ''),
                    r.get('clientSignature', ''),
                    r.get('status', 'draft'),
                    r.get('createdAt', '')
                ))

            _stamp_tenant(cursor, 'daily_reports', incoming_ids, tenant_id)

        # 8. Time Sheets (DHT)
        if 'timeSheets' in data:
            sheets_list = data.get('timeSheets', [])
            incoming_ids = [t.get('id') for t in sheets_list if t.get('id')]
            _delete_replace_scope(cursor, 'time_sheets', incoming_ids, tenant_id, replace_missing)

            for t in sheets_list:
                cursor.execute("""
                INSERT OR REPLACE INTO time_sheets (
                    id, work_order_id, work_order_title, client_id, client_name,
                    period_start, period_end, title, items, total_normal_hours,
                    total_extra50_hours, total_extra100_hours, total_hours,
                    total_billed_amount, status, notes, client_approver_name,
                    client_approver_role, requester_id, client_approval_signature,
                    contractor_signature, created_at
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """, (
                    t.get('id'),
                    t.get('workOrderId'),
                    t.get('workOrderTitle', ''),
                    t.get('clientId'),
                    t.get('clientName'),
                    t.get('periodStart', ''),
                    t.get('periodEnd', ''),
                    t.get('title'),
                    json.dumps(t.get('items', [])),
                    float(t.get('totalNormalHours', 0.0)),
                    float(t.get('totalExtra50Hours', 0.0)),
                    float(t.get('totalExtra100Hours', 0.0)),
                    float(t.get('totalHours', 0.0)),
                    float(t.get('totalBilledAmount', 0.0)),
                    t.get('status', 'draft'),
                    t.get('notes', ''),
                    t.get('clientApproverName', ''),
                    t.get('clientApproverRole', ''),
                    t.get('requesterId', ''),
                    t.get('clientApprovalSignature', ''),
                    t.get('contractorSignature', ''),
                    t.get('createdAt', '')
                ))

            _stamp_tenant(cursor, 'time_sheets', incoming_ids, tenant_id)

        # 9. Measurement Bulletins (BM)
        if 'measurementBulletins' in data:
            bms_list = data.get('measurementBulletins', [])
            incoming_ids = [b.get('id') for b in bms_list if b.get('id')]
            _delete_replace_scope(cursor, 'measurement_bulletins', incoming_ids, tenant_id, replace_missing)

            for b in bms_list:
                cursor.execute("""
                INSERT OR REPLACE INTO measurement_bulletins (
                    id, bulletin_number, work_order_id, work_order_title, client_id,
                    client_name, contract_ref, period_start, period_end, title,
                    items, subtotal_current_period, retention_percent, retention_amount,
                    tax_retention_percent, tax_retention_amount, net_amount_to_invoice,
                    status, notes, fiscal_inspector_name, fiscal_inspector_role,
                    requester_id, fiscal_approval_signature, contractor_signature, created_at
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """, (
                    b.get('id'),
                    int(b.get('bulletinNumber', 1)),
                    b.get('workOrderId'),
                    b.get('workOrderTitle', ''),
                    b.get('clientId'),
                    b.get('clientName'),
                    b.get('contractRef', ''),
                    b.get('periodStart', ''),
                    b.get('periodEnd', ''),
                    b.get('title'),
                    json.dumps(b.get('items', [])),
                    float(b.get('subtotalCurrentPeriod', 0.0)),
                    float(b.get('retentionPercent', 0.0)),
                    float(b.get('retentionAmount', 0.0)),
                    float(b.get('taxRetentionPercent', 0.0)),
                    float(b.get('taxRetentionAmount', 0.0)),
                    float(b.get('netAmountToInvoice', 0.0)),
                    b.get('status', 'draft'),
                    b.get('notes', ''),
                    b.get('fiscalInspectorName', ''),
                    b.get('fiscalInspectorRole', ''),
                    b.get('requesterId', ''),
                    b.get('fiscalApprovalSignature', ''),
                    b.get('contractorSignature', ''),
                    b.get('createdAt', '')
                ))

            _stamp_tenant(cursor, 'measurement_bulletins', incoming_ids, tenant_id)

        # 10. Transactions
        if 'transactions' in data:
            txs_list = data.get('transactions', [])
            incoming_ids = [tx.get('id') for tx in txs_list if tx.get('id')]
            _delete_replace_scope(cursor, 'transactions', incoming_ids, tenant_id, replace_missing)

            for tx in txs_list:
                cursor.execute("""
                INSERT OR REPLACE INTO transactions (
                    id, type, description, amount, category, date, status,
                    payment_method, client_id, client_name, related_work_order_id, created_at
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """, (
                    tx.get('id'),
                    tx.get('type', 'income'),
                    tx.get('description'),
                    float(tx.get('amount', 0.0)),
                    tx.get('category', ''),
                    tx.get('date', ''),
                    tx.get('status', 'pending'),
                    tx.get('paymentMethod', ''),
                    tx.get('clientId', ''),
                    tx.get('clientName', ''),
                    tx.get('relatedWorkOrderId', ''),
                    tx.get('createdAt', '')
                ))

            _stamp_tenant(cursor, 'transactions', incoming_ids, tenant_id)

        conn.commit()
        conn.close()
        imported = {k: len(data[k]) for k in (
            "companies","users","clients","services","contracts","shifts","equipmentTags",
            "launchAssets","teamMembers","quotes","workOrders","dailyReports",
            "timeSheets","measurementBulletins","transactions"
        ) if isinstance(data.get(k), list)}
        return {
            "success": True,
            "message": "Dados sincronizados com o SQLite3 com sucesso.",
            "tenantId": tenant_id,
            "imported": imported,
        }
    except Exception as e:
        conn.close()
        return {"success": False, "error": str(e)}

def snake_to_camel(s: str) -> str:
    if s == 'safety_dds':
        return 'safetyDDS'
    components = s.split('_')
    return components[0] + ''.join(x.title() for x in components[1:])

def export_all_json(tenant_id: str | None = None) -> dict:
    """
    Exporta o conteúdo do SQLite para JSON compatível com a aplicação.
    Com tenant_id: exporta apenas dados desse tenant (e legados NULL).
    """
    init_db()
    try:
        ensure_schema_upgrades()
    except Exception:
        pass
    try:
        from db import ensure_saas_schema
        ensure_saas_schema()
    except Exception:
        pass
    conn = get_connection()
    cursor = conn.cursor()

    def fetch_all(table_name):
        if tenant_id:
            try:
                # Isolamento estrito: não mistura legados NULL de outros contextos
                cursor.execute(
                    f"SELECT * FROM {table_name} WHERE tenant_id = ?",
                    (tenant_id,),
                )
            except Exception:
                cursor.execute(f"SELECT * FROM {table_name}")
        else:
            cursor.execute(f"SELECT * FROM {table_name}")
        cols = [c[0] for c in cursor.description]
        rows = cursor.fetchall()
        result = []
        for r in rows:
            d = {}
            for idx, c in enumerate(cols):
                val = r[idx]
                prop_name = snake_to_camel(c)
                if isinstance(val, str) and (val.startswith('[') or val.startswith('{')):
                    try:
                        val = json.loads(val)
                    except Exception:
                        pass
                if c in ('is_default', 'is_active', 'completed', 'is_owner'):
                    val = bool(val)
                d[prop_name] = val
            result.append(d)
        return result

    companies = fetch_all("companies")
    active_company = companies[0] if len(companies) > 0 else {}
    users = fetch_all("users")
    current_user_id = users[0]["id"] if len(users) > 0 else "usr_admin"

    clients = fetch_all("clients")
    services = fetch_all("services")
    equipment_tags = fetch_all("equipment_tags")
    launch_assets = fetch_all("launch_assets")
    team_members = fetch_all("team_members")
    contracts = fetch_all("contracts")
    try:
        shifts = fetch_all("shifts")
    except Exception:
        shifts = []
    quotes = fetch_all("quotes")
    work_orders = fetch_all("work_orders")
    daily_reports = fetch_all("daily_reports")
    time_sheets = fetch_all("time_sheets")
    measurement_bulletins = fetch_all("measurement_bulletins")
    transactions = fetch_all("transactions")

    # Remove senhas do export
    users_safe = []
    for u in users:
        row = dict(u)
        row.pop("password", None)
        users_safe.append(row)

    data = {
        "version": 3,
        "format": "autogestao-full-backup",
        "databaseEngine": "SQLite3 DB-API 2.0 (autogestao.db)",
        "exportedAt": datetime.utcnow().isoformat() + "Z",
        "tenantId": tenant_id,
        "company": active_company,
        "companies": companies,
        "activeCompanyId": active_company.get("id", "emp_matriz"),
        "users": users_safe,
        "currentUserId": current_user_id,
        "clients": clients,
        "services": services,
        "equipmentTags": equipment_tags,
        "launchAssets": launch_assets,
        "teamMembers": team_members,
        "contracts": contracts,
        "shifts": shifts,
        "quotes": quotes,
        "workOrders": work_orders,
        "dailyReports": daily_reports,
        "timeSheets": time_sheets,
        "measurementBulletins": measurement_bulletins,
        "transactions": transactions,
        # aliases legados (compatibilidade com versões anteriores na restauração)
        "equipment_tags": equipment_tags,
        "contracts_list": contracts,
        "counts": {
            "companies": len(companies),
            "users": len(users_safe),
            "clients": len(clients),
            "services": len(services),
            "contracts": len(contracts),
            "shifts": len(shifts),
            "equipmentTags": len(equipment_tags),
            "launchAssets": len(launch_assets),
            "teamMembers": len(team_members),
            "quotes": len(quotes),
            "workOrders": len(work_orders),
            "dailyReports": len(daily_reports),
            "timeSheets": len(time_sheets),
            "measurementBulletins": len(measurement_bulletins),
            "transactions": len(transactions),
        },
    }

    conn.close()
    return data

def main():
    if len(sys.argv) < 2:
        print(json.dumps({"error": "Nenhum comando fornecido"}))
        sys.exit(1)

    cmd = sys.argv[1]

    if cmd == '--status':
        print(json.dumps(get_stats()))
    elif cmd == '--tables':
        print(json.dumps(get_all_tables_info()))
    elif cmd == '--query':
        if len(sys.argv) < 3:
            print(json.dumps({"error": "Consulta SQL ausente"}))
            sys.exit(1)
        sql = sys.argv[2]
        params = None
        if len(sys.argv) >= 4:
            try:
                params = json.loads(sys.argv[3])
            except Exception:
                params = None
        print(json.dumps(run_query(sql, params)))
    elif cmd in ('--sync', '--sync-stdin'):
        input_data = sys.stdin.read()
        try:
            parsed = json.loads(input_data)
            res = sync_from_json(parsed)
            print(json.dumps(res))
        except Exception as e:
            print(json.dumps({"success": False, "error": str(e)}))
    elif cmd == '--export-json':
        print(json.dumps(export_all_json()))
    else:
        print(json.dumps({"error": f"Comando desconhecido: {cmd}"}))
        sys.exit(1)

if __name__ == '__main__':
    main()
