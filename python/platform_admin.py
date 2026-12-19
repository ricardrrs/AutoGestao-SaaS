#!/usr/bin/env python3
"""
Super-admin da plataforma SaaS — gestão de tenants e assinaturas.
Credenciais via ambiente (não misturar com usuários de tenant).
"""

from __future__ import annotations

import os
import json
from datetime import datetime
from typing import Any, Dict, List, Optional

from db import get_connection

PLATFORM_ADMIN_EMAIL = (os.environ.get("PLATFORM_ADMIN_EMAIL") or "platform@autogestao.com.br").strip().lower()
PLATFORM_ADMIN_PASSWORD = os.environ.get("PLATFORM_ADMIN_PASSWORD") or "platform_admin"
PLATFORM_ADMIN_NAME = os.environ.get("PLATFORM_ADMIN_NAME") or "Administrador da Plataforma"


def _now() -> str:
    return datetime.utcnow().isoformat() + "Z"


def verify_platform_credentials(email: str, password: str) -> bool:
    email = (email or "").strip().lower()
    return email == PLATFORM_ADMIN_EMAIL and password == PLATFORM_ADMIN_PASSWORD


def platform_user_payload() -> dict:
    return {
        "id": "platform_admin",
        "name": PLATFORM_ADMIN_NAME,
        "email": PLATFORM_ADMIN_EMAIL,
        "role": "platform_admin",
        "status": "active",
        "isPlatformAdmin": True,
        "tenantId": None,
        "permissions": {"platform": True},
        "companyIds": [],
        "clientIds": [],
    }


def list_tenants() -> List[Dict[str, Any]]:
    conn = get_connection()
    cur = conn.cursor()
    cur.execute(
        """
        SELECT t.*,
               p.code AS plan_code,
               p.name AS plan_name,
               p.price_cents AS plan_price_cents,
               s.status AS subscription_status,
               s.current_period_end,
               s.cancel_at_period_end,
               s.stripe_subscription_id,
               (SELECT COUNT(*) FROM users u WHERE u.tenant_id = t.id) AS users_count,
               (SELECT COUNT(*) FROM clients c WHERE c.tenant_id = t.id) AS clients_count
        FROM tenants t
        LEFT JOIN plans p ON p.id = t.plan_id
        LEFT JOIN subscriptions s ON s.tenant_id = t.id
        ORDER BY t.created_at DESC
        """
    )
    rows = [dict(r) for r in cur.fetchall()]
    conn.close()
    return rows


def get_tenant_detail(tenant_id: str) -> Optional[Dict[str, Any]]:
    conn = get_connection()
    cur = conn.cursor()
    cur.execute(
        """
        SELECT t.*,
               p.code AS plan_code,
               p.name AS plan_name,
               p.price_cents AS plan_price_cents,
               s.id AS subscription_id,
               s.status AS subscription_status,
               s.current_period_start,
               s.current_period_end,
               s.cancel_at_period_end,
               s.stripe_subscription_id
        FROM tenants t
        LEFT JOIN plans p ON p.id = t.plan_id
        LEFT JOIN subscriptions s ON s.tenant_id = t.id
        WHERE t.id = ?
        """,
        (tenant_id,),
    )
    row = cur.fetchone()
    if not row:
        conn.close()
        return None
    detail = dict(row)

    cur.execute(
        "SELECT id, name, email, role, status, is_owner, created_at, last_login FROM users WHERE tenant_id = ? ORDER BY created_at",
        (tenant_id,),
    )
    detail["users"] = [dict(r) for r in cur.fetchall()]

    cur.execute(
        """
        SELECT id, event_type, stripe_event_id, processed_at
        FROM billing_events
        WHERE tenant_id = ?
        ORDER BY processed_at DESC
        LIMIT 30
        """,
        (tenant_id,),
    )
    detail["billing_events"] = [dict(r) for r in cur.fetchall()]

    cur.execute("SELECT COUNT(*) AS c FROM clients WHERE tenant_id = ?", (tenant_id,))
    detail["clients_count"] = cur.fetchone()["c"]
    cur.execute("SELECT COUNT(*) AS c FROM work_orders WHERE tenant_id = ?", (tenant_id,))
    detail["work_orders_count"] = cur.fetchone()["c"]
    cur.execute("SELECT COUNT(*) AS c FROM quotes WHERE tenant_id = ?", (tenant_id,))
    detail["quotes_count"] = cur.fetchone()["c"]

    conn.close()
    return detail


def set_tenant_status(tenant_id: str, status: str) -> Dict[str, Any]:
    allowed = {"active", "trial", "past_due", "cancelled", "suspended"}
    if status not in allowed:
        return {"error": f"Status inválido. Use: {', '.join(sorted(allowed))}"}

    conn = get_connection()
    cur = conn.cursor()
    cur.execute("SELECT id FROM tenants WHERE id = ?", (tenant_id,))
    if not cur.fetchone():
        conn.close()
        return {"error": "Tenant não encontrado"}

    cur.execute(
        "UPDATE tenants SET status = ?, updated_at = ? WHERE id = ?",
        (status, _now(), tenant_id),
    )
    # Alinha subscription local
    sub_status = {
        "active": "active",
        "trial": "trialing",
        "past_due": "past_due",
        "cancelled": "canceled",
        "suspended": "canceled",
    }.get(status, status)
    cur.execute(
        "UPDATE subscriptions SET status = ?, updated_at = ? WHERE tenant_id = ?",
        (sub_status, _now(), tenant_id),
    )
    conn.commit()
    conn.close()
    return {"ok": True, "tenant_id": tenant_id, "status": status}


def platform_stats() -> Dict[str, Any]:
    conn = get_connection()
    cur = conn.cursor()

    def count(sql: str, params=()):
        cur.execute(sql, params)
        return int(cur.fetchone()[0])

    stats = {
        "tenants_total": count("SELECT COUNT(*) FROM tenants"),
        "tenants_active": count("SELECT COUNT(*) FROM tenants WHERE status = 'active'"),
        "tenants_trial": count("SELECT COUNT(*) FROM tenants WHERE status = 'trial'"),
        "tenants_past_due": count("SELECT COUNT(*) FROM tenants WHERE status = 'past_due'"),
        "tenants_cancelled": count(
            "SELECT COUNT(*) FROM tenants WHERE status IN ('cancelled', 'suspended')"
        ),
        "users_total": count("SELECT COUNT(*) FROM users WHERE tenant_id IS NOT NULL"),
        "plans": [],
    }

    cur.execute(
        """
        SELECT p.code, p.name, p.price_cents, COUNT(t.id) AS tenants
        FROM plans p
        LEFT JOIN tenants t ON t.plan_id = p.id
        GROUP BY p.id
        ORDER BY p.sort_order
        """
    )
    stats["plans"] = [dict(r) for r in cur.fetchall()]

    cur.execute(
        """
        SELECT id, name, email, status, created_at
        FROM tenants
        ORDER BY created_at DESC
        LIMIT 5
        """
    )
    stats["recent_tenants"] = [dict(r) for r in cur.fetchall()]
    conn.close()
    return stats


def list_plans_admin() -> List[Dict[str, Any]]:
    conn = get_connection()
    cur = conn.cursor()
    cur.execute("SELECT * FROM plans ORDER BY sort_order")
    rows = [dict(r) for r in cur.fetchall()]
    conn.close()
    for r in rows:
        if isinstance(r.get("features"), str):
            try:
                r["features"] = json.loads(r["features"])
            except Exception:
                r["features"] = []
    return rows


def reset_tenant_admin_password(tenant_id: str, new_password: str = "admin") -> dict:
    """Redefine a senha do owner/admin do tenant (recuperação pós-backup) com bcrypt."""
    from security import hash_password, validate_password_strength

    ok_pw, msg = validate_password_strength(new_password)
    if not ok_pw:
        return {"error": msg}

    conn = get_connection()
    cur = conn.cursor()
    cur.execute(
        """
        SELECT id, email, name FROM users
        WHERE tenant_id = ?
          AND (IFNULL(is_owner, 0) = 1 OR lower(role) = 'admin')
        ORDER BY IFNULL(is_owner, 0) DESC, created_at ASC
        LIMIT 1
        """,
        (tenant_id,),
    )
    row = cur.fetchone()
    if not row:
        cur.execute(
            "SELECT id, email, name FROM users WHERE tenant_id = ? ORDER BY created_at ASC LIMIT 1",
            (tenant_id,),
        )
        row = cur.fetchone()
    if not row:
        conn.close()
        return {"error": "Nenhum usuário encontrado neste tenant"}
    uid = row["id"] if hasattr(row, "keys") else row[0]
    email = row["email"] if hasattr(row, "keys") else row[1]
    hashed = hash_password(new_password)
    cur.execute("UPDATE users SET password = ? WHERE id = ?", (hashed, uid))
    conn.commit()
    conn.close()
    # Não devolve a senha em texto no response de produção
    return {"ok": True, "user_id": uid, "email": email, "password_reset": True}
