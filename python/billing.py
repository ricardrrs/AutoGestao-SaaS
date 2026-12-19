#!/usr/bin/env python3
"""
Módulo de Billing / Assinaturas — AutoGestão SaaS
Integração com Stripe Billing (checkout + customer portal + webhooks).
"""

from __future__ import annotations

import os
import json
import uuid
from datetime import datetime, timedelta
from typing import Any, Dict, List, Optional, Tuple

from db import get_connection

# ---------------------------------------------------------------------------
# Configuração (variáveis de ambiente)
# ---------------------------------------------------------------------------

STRIPE_SECRET_KEY = os.environ.get("STRIPE_SECRET_KEY", "")
STRIPE_PUBLISHABLE_KEY = os.environ.get("STRIPE_PUBLISHABLE_KEY", "")
STRIPE_WEBHOOK_SECRET = os.environ.get("STRIPE_WEBHOOK_SECRET", "")
FRONTEND_URL = os.environ.get("FRONTEND_URL", "http://localhost:5173").rstrip("/")

# Mapeamento code do plano → Price ID do Stripe (preencher no .env)
STRIPE_PRICE_MAP = {
    "starter": os.environ.get("STRIPE_PRICE_STARTER", ""),
    "professional": os.environ.get("STRIPE_PRICE_PROFESSIONAL", ""),
    "enterprise": os.environ.get("STRIPE_PRICE_ENTERPRISE", ""),
}

TRIAL_DAYS = 14


def _now() -> str:
    return datetime.utcnow().isoformat() + "Z"


def _uid() -> str:
    return str(uuid.uuid4())


def stripe_enabled() -> bool:
    return bool(STRIPE_SECRET_KEY)


def get_stripe():
    """Lazy import do stripe para não quebrar se a lib não estiver instalada."""
    if not stripe_enabled():
        return None
    try:
        import stripe
        stripe.api_key = STRIPE_SECRET_KEY
        return stripe
    except ImportError:
        return None


# ---------------------------------------------------------------------------
# Planos (seed + leitura)
# ---------------------------------------------------------------------------

DEFAULT_PLANS = [
    {
        "id": "plan_trial",
        "code": "trial",
        "name": "Trial",
        "description": "14 dias grátis para conhecer o sistema",
        "price_cents": 0,
        "currency": "BRL",
        "interval": "month",
        "max_users": 3,
        "max_companies": 1,
        "max_clients": 20,
        "features": json.dumps([
            "Ordens de Serviço",
            "RDO",
            "Medições",
            "Financeiro básico",
        ], ensure_ascii=False),
        "is_active": 1,
        "sort_order": 0,
    },
    {
        "id": "plan_starter",
        "code": "starter",
        "name": "Starter",
        "description": "Ideal para equipes pequenas",
        "price_cents": 9700,          # R$ 97,00
        "currency": "BRL",
        "interval": "month",
        "max_users": 5,
        "max_companies": 2,
        "max_clients": 100,
        "features": json.dumps([
            "Tudo do Trial",
            "Até 5 usuários",
            "2 empresas/filiais",
            "Suporte por e-mail",
        ], ensure_ascii=False),
        "is_active": 1,
        "sort_order": 10,
    },
    {
        "id": "plan_professional",
        "code": "professional",
        "name": "Professional",
        "description": "Para empresas em crescimento",
        "price_cents": 19700,         # R$ 197,00
        "currency": "BRL",
        "interval": "month",
        "max_users": 15,
        "max_companies": 5,
        "max_clients": 0,             # 0 = ilimitado
        "features": json.dumps([
            "Tudo do Starter",
            "Até 15 usuários",
            "5 empresas/filiais",
            "Clientes ilimitados",
            "Relatórios gerenciais",
            "Suporte prioritário",
        ], ensure_ascii=False),
        "is_active": 1,
        "sort_order": 20,
    },
    {
        "id": "plan_enterprise",
        "code": "enterprise",
        "name": "Enterprise",
        "description": "Sob medida para grandes operações",
        "price_cents": 0,             # sob consulta
        "currency": "BRL",
        "interval": "month",
        "max_users": 0,
        "max_companies": 0,
        "max_clients": 0,
        "features": json.dumps([
            "Usuários e filiais ilimitados",
            "White-label",
            "API dedicada",
            "SLA e suporte dedicado",
            "Onboarding assistido",
        ], ensure_ascii=False),
        "is_active": 1,
        "sort_order": 30,
    },
]


def seed_plans(conn=None) -> None:
    close = False
    if conn is None:
        conn = get_connection()
        close = True
    cur = conn.cursor()
    for p in DEFAULT_PLANS:
        cur.execute(
            """
            INSERT OR IGNORE INTO plans
            (id, code, name, description, price_cents, currency, interval,
             max_users, max_companies, max_clients, features, is_active, sort_order, created_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                p["id"], p["code"], p["name"], p["description"],
                p["price_cents"], p["currency"], p["interval"],
                p["max_users"], p["max_companies"], p["max_clients"],
                p["features"], p["is_active"], p["sort_order"], _now(),
            ),
        )
    conn.commit()
    if close:
        conn.close()


def list_plans(active_only: bool = True) -> List[Dict[str, Any]]:
    conn = get_connection()
    cur = conn.cursor()
    if active_only:
        cur.execute("SELECT * FROM plans WHERE is_active = 1 ORDER BY sort_order")
    else:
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


def get_plan_by_code(code: str) -> Optional[Dict[str, Any]]:
    conn = get_connection()
    cur = conn.cursor()
    cur.execute("SELECT * FROM plans WHERE code = ?", (code,))
    row = cur.fetchone()
    conn.close()
    if not row:
        return None
    d = dict(row)
    if isinstance(d.get("features"), str):
        try:
            d["features"] = json.loads(d["features"])
        except Exception:
            d["features"] = []
    return d


def get_plan(plan_id: str) -> Optional[Dict[str, Any]]:
    conn = get_connection()
    cur = conn.cursor()
    cur.execute("SELECT * FROM plans WHERE id = ?", (plan_id,))
    row = cur.fetchone()
    conn.close()
    return dict(row) if row else None


# ---------------------------------------------------------------------------
# Tenants
# ---------------------------------------------------------------------------

def create_tenant(
    name: str,
    email: str,
    document: str = "",
    phone: str = "",
    plan_code: str = "trial",
) -> Dict[str, Any]:
    """Cria um novo tenant em trial."""
    plan = get_plan_by_code(plan_code) or get_plan_by_code("trial")
    tenant_id = _uid()
    slug = _slugify(name) + "-" + tenant_id[:8]
    trial_ends = (datetime.utcnow() + timedelta(days=TRIAL_DAYS)).isoformat() + "Z"

    conn = get_connection()
    cur = conn.cursor()
    cur.execute(
        """
        INSERT INTO tenants
        (id, name, slug, document, email, phone, status, trial_ends_at,
         plan_id, stripe_customer_id, created_at, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, 'trial', ?, ?, NULL, ?, ?)
        """,
        (tenant_id, name, slug, document, email, phone, trial_ends,
         plan["id"] if plan else None, _now(), _now()),
    )

    # Cria subscription em trial
    sub_id = _uid()
    cur.execute(
        """
        INSERT INTO subscriptions
        (id, tenant_id, plan_id, stripe_subscription_id, status,
         current_period_start, current_period_end, cancel_at_period_end,
         created_at, updated_at)
        VALUES (?, ?, ?, NULL, 'trialing', ?, ?, 0, ?, ?)
        """,
        (
            sub_id, tenant_id, plan["id"] if plan else None,
            _now(), trial_ends, _now(), _now(),
        ),
    )
    conn.commit()
    conn.close()

    return {
        "id": tenant_id,
        "name": name,
        "slug": slug,
        "status": "trial",
        "trial_ends_at": trial_ends,
        "plan_id": plan["id"] if plan else None,
        "plan_code": plan["code"] if plan else "trial",
    }


def get_tenant(tenant_id: str) -> Optional[Dict[str, Any]]:
    conn = get_connection()
    cur = conn.cursor()
    cur.execute("SELECT * FROM tenants WHERE id = ?", (tenant_id,))
    row = cur.fetchone()
    conn.close()
    return dict(row) if row else None


def get_tenant_subscription(tenant_id: str) -> Optional[Dict[str, Any]]:
    conn = get_connection()
    cur = conn.cursor()
    cur.execute(
        """
        SELECT s.*, p.code AS plan_code, p.name AS plan_name,
               p.price_cents, p.max_users, p.max_companies, p.max_clients
        FROM subscriptions s
        LEFT JOIN plans p ON p.id = s.plan_id
        WHERE s.tenant_id = ?
        ORDER BY s.created_at DESC
        LIMIT 1
        """,
        (tenant_id,),
    )
    row = cur.fetchone()
    conn.close()
    return dict(row) if row else None


def tenant_is_active(tenant_id: str) -> Tuple[bool, str]:
    """
    Retorna (ok, reason).
    ok=True se o tenant pode usar o sistema normalmente.
    """
    tenant = get_tenant(tenant_id)
    if not tenant:
        return False, "tenant_not_found"

    status = tenant.get("status") or ""
    if status in ("active",):
        return True, "active"
    if status == "trial":
        ends = tenant.get("trial_ends_at") or ""
        if ends and ends > _now():
            return True, "trial"
        return False, "trial_expired"
    if status == "past_due":
        return False, "past_due"
    if status in ("cancelled", "suspended"):
        return False, status
    return False, "unknown_status"


def count_tenant_users(tenant_id: str) -> int:
    conn = get_connection()
    cur = conn.cursor()
    cur.execute(
        "SELECT COUNT(*) AS c FROM users WHERE tenant_id = ? AND status = 'active'",
        (tenant_id,),
    )
    n = cur.fetchone()["c"]
    conn.close()
    return int(n)


def check_plan_limits(tenant_id: str, resource: str = "users") -> Tuple[bool, str]:
    """Verifica se o tenant ainda pode criar o recurso (users | companies | clients)."""
    sub = get_tenant_subscription(tenant_id)
    if not sub:
        return False, "no_subscription"

    limits = {
        "users": sub.get("max_users") or 0,
        "companies": sub.get("max_companies") or 0,
        "clients": sub.get("max_clients") or 0,
    }
    limit = limits.get(resource, 0)
    if limit == 0:  # 0 = ilimitado
        return True, "unlimited"

    conn = get_connection()
    cur = conn.cursor()
    table_map = {
        "users": ("users", "status = 'active'"),
        "companies": ("companies", "is_active = 1"),
        "clients": ("clients", "1=1"),
    }
    table, extra = table_map.get(resource, (None, None))
    if not table:
        conn.close()
        return True, "unknown_resource"

    cur.execute(
        f"SELECT COUNT(*) AS c FROM {table} WHERE tenant_id = ? AND {extra}",
        (tenant_id,),
    )
    current = int(cur.fetchone()["c"])
    conn.close()

    if current >= limit:
        return False, f"limit_reached:{resource}:{limit}"
    return True, f"ok:{current}/{limit}"


# ---------------------------------------------------------------------------
# Stripe helpers
# ---------------------------------------------------------------------------

def ensure_stripe_customer(tenant_id: str) -> Optional[str]:
    """Garante que o tenant tem um customer no Stripe. Retorna customer_id."""
    stripe = get_stripe()
    if not stripe:
        return None

    tenant = get_tenant(tenant_id)
    if not tenant:
        return None
    if tenant.get("stripe_customer_id"):
        return tenant["stripe_customer_id"]

    customer = stripe.Customer.create(
        email=tenant.get("email") or "",
        name=tenant.get("name") or "",
        metadata={"tenant_id": tenant_id},
    )
    conn = get_connection()
    conn.execute(
        "UPDATE tenants SET stripe_customer_id = ?, updated_at = ? WHERE id = ?",
        (customer.id, _now(), tenant_id),
    )
    conn.commit()
    conn.close()
    return customer.id


def create_checkout_session(tenant_id: str, plan_code: str) -> Dict[str, Any]:
    """
    Cria uma Stripe Checkout Session em modo subscription.
    Retorna {url, session_id} ou {error}.
    """
    stripe = get_stripe()
    if not stripe:
        return {"error": "Stripe não configurado. Defina STRIPE_SECRET_KEY."}

    price_id = STRIPE_PRICE_MAP.get(plan_code)
    if not price_id:
        return {"error": f"Price ID não configurado para o plano '{plan_code}'."}

    customer_id = ensure_stripe_customer(tenant_id)
    if not customer_id:
        return {"error": "Não foi possível criar/obter o customer no Stripe."}

    try:
        session = stripe.checkout.Session.create(
            customer=customer_id,
            mode="subscription",
            line_items=[{"price": price_id, "quantity": 1}],
            success_url=f"{FRONTEND_URL}/billing?success=1&session_id={{CHECKOUT_SESSION_ID}}",
            cancel_url=f"{FRONTEND_URL}/billing?cancelled=1",
            metadata={"tenant_id": tenant_id, "plan_code": plan_code},
            subscription_data={"metadata": {"tenant_id": tenant_id, "plan_code": plan_code}},
            allow_promotion_codes=True,
        )
        return {"url": session.url, "session_id": session.id}
    except Exception as e:
        return {"error": str(e)}


def create_portal_session(tenant_id: str) -> Dict[str, Any]:
    """Abre o Stripe Customer Portal para o tenant gerenciar a assinatura."""
    stripe = get_stripe()
    if not stripe:
        return {"error": "Stripe não configurado."}

    tenant = get_tenant(tenant_id)
    if not tenant or not tenant.get("stripe_customer_id"):
        return {"error": "Tenant sem customer no Stripe. Faça o primeiro pagamento."}

    try:
        session = stripe.billing_portal.Session.create(
            customer=tenant["stripe_customer_id"],
            return_url=f"{FRONTEND_URL}/billing",
        )
        return {"url": session.url}
    except Exception as e:
        return {"error": str(e)}


def handle_stripe_webhook(payload: bytes, sig_header: str) -> Dict[str, Any]:
    """
    Processa eventos do Stripe.
    Eventos relevantes:
      - checkout.session.completed
      - customer.subscription.updated
      - customer.subscription.deleted
      - invoice.payment_failed
      - invoice.paid
    """
    stripe = get_stripe()
    if not stripe:
        return {"error": "Stripe não configurado"}

    try:
        event = stripe.Webhook.construct_event(
            payload, sig_header, STRIPE_WEBHOOK_SECRET
        )
    except Exception as e:
        return {"error": f"Webhook signature inválida: {e}"}

    event_type = event["type"]
    data = event["data"]["object"]

    # Log do evento
    _log_billing_event(
        tenant_id=data.get("metadata", {}).get("tenant_id")
        or _extract_tenant_from_customer(data.get("customer")),
        event_type=event_type,
        stripe_event_id=event["id"],
        payload=event,
    )

    if event_type == "checkout.session.completed":
        _on_checkout_completed(data)
    elif event_type in ("customer.subscription.updated", "customer.subscription.created"):
        _on_subscription_updated(data)
    elif event_type == "customer.subscription.deleted":
        _on_subscription_deleted(data)
    elif event_type == "invoice.payment_failed":
        _on_payment_failed(data)
    elif event_type == "invoice.paid":
        _on_invoice_paid(data)

    return {"received": True, "type": event_type}


# ---------------------------------------------------------------------------
# Handlers internos de webhook
# ---------------------------------------------------------------------------

def _extract_tenant_from_customer(customer_id: Optional[str]) -> Optional[str]:
    if not customer_id:
        return None
    conn = get_connection()
    cur = conn.cursor()
    cur.execute("SELECT id FROM tenants WHERE stripe_customer_id = ?", (customer_id,))
    row = cur.fetchone()
    conn.close()
    return row["id"] if row else None


def _log_billing_event(tenant_id, event_type, stripe_event_id, payload):
    conn = get_connection()
    conn.execute(
        """
        INSERT INTO billing_events
        (id, tenant_id, event_type, stripe_event_id, payload, processed_at)
        VALUES (?, ?, ?, ?, ?, ?)
        """,
        (
            _uid(),
            tenant_id,
            event_type,
            stripe_event_id,
            json.dumps(payload, default=str, ensure_ascii=False),
            _now(),
        ),
    )
    conn.commit()
    conn.close()


def _on_checkout_completed(session: dict):
    tenant_id = (session.get("metadata") or {}).get("tenant_id")
    plan_code = (session.get("metadata") or {}).get("plan_code")
    if not tenant_id:
        return

    plan = get_plan_by_code(plan_code) if plan_code else None
    sub_id = session.get("subscription")

    conn = get_connection()
    # Atualiza tenant
    conn.execute(
        """
        UPDATE tenants
        SET status = 'active', plan_id = ?, updated_at = ?
        WHERE id = ?
        """,
        (plan["id"] if plan else None, _now(), tenant_id),
    )
    # Atualiza ou cria subscription
    if sub_id:
        conn.execute(
            """
            UPDATE subscriptions
            SET stripe_subscription_id = ?, status = 'active',
                plan_id = ?, updated_at = ?
            WHERE tenant_id = ?
            """,
            (sub_id, plan["id"] if plan else None, _now(), tenant_id),
        )
    conn.commit()
    conn.close()


def _on_subscription_updated(sub: dict):
    tenant_id = (sub.get("metadata") or {}).get("tenant_id")
    if not tenant_id:
        tenant_id = _extract_tenant_from_customer(sub.get("customer"))
    if not tenant_id:
        return

    status_map = {
        "active": "active",
        "trialing": "trial",
        "past_due": "past_due",
        "canceled": "cancelled",
        "unpaid": "past_due",
        "incomplete": "past_due",
        "incomplete_expired": "cancelled",
    }
    stripe_status = sub.get("status", "")
    tenant_status = status_map.get(stripe_status, "past_due")

    period_start = datetime.utcfromtimestamp(sub["current_period_start"]).isoformat() + "Z" if sub.get("current_period_start") else None
    period_end = datetime.utcfromtimestamp(sub["current_period_end"]).isoformat() + "Z" if sub.get("current_period_end") else None

    conn = get_connection()
    conn.execute(
        "UPDATE tenants SET status = ?, updated_at = ? WHERE id = ?",
        (tenant_status, _now(), tenant_id),
    )
    conn.execute(
        """
        UPDATE subscriptions
        SET status = ?, current_period_start = ?, current_period_end = ?,
            cancel_at_period_end = ?, stripe_subscription_id = ?, updated_at = ?
        WHERE tenant_id = ?
        """,
        (
            stripe_status,
            period_start,
            period_end,
            1 if sub.get("cancel_at_period_end") else 0,
            sub.get("id"),
            _now(),
            tenant_id,
        ),
    )
    conn.commit()
    conn.close()


def _on_subscription_deleted(sub: dict):
    tenant_id = (sub.get("metadata") or {}).get("tenant_id")
    if not tenant_id:
        tenant_id = _extract_tenant_from_customer(sub.get("customer"))
    if not tenant_id:
        return

    conn = get_connection()
    conn.execute(
        "UPDATE tenants SET status = 'cancelled', updated_at = ? WHERE id = ?",
        (_now(), tenant_id),
    )
    conn.execute(
        "UPDATE subscriptions SET status = 'canceled', updated_at = ? WHERE tenant_id = ?",
        (_now(), tenant_id),
    )
    conn.commit()
    conn.close()


def _on_payment_failed(invoice: dict):
    tenant_id = _extract_tenant_from_customer(invoice.get("customer"))
    if not tenant_id:
        return
    conn = get_connection()
    conn.execute(
        "UPDATE tenants SET status = 'past_due', updated_at = ? WHERE id = ?",
        (_now(), tenant_id),
    )
    conn.commit()
    conn.close()


def _on_invoice_paid(invoice: dict):
    tenant_id = _extract_tenant_from_customer(invoice.get("customer"))
    if not tenant_id:
        return
    conn = get_connection()
    conn.execute(
        "UPDATE tenants SET status = 'active', updated_at = ? WHERE id = ?",
        (_now(), tenant_id),
    )
    conn.commit()
    conn.close()


# ---------------------------------------------------------------------------
# Utilitários
# ---------------------------------------------------------------------------

def _slugify(text: str) -> str:
    import re
    text = (text or "").lower().strip()
    text = re.sub(r"[^\w\s-]", "", text)
    text = re.sub(r"[\s_-]+", "-", text)
    return text[:40] or "tenant"


def get_billing_summary(tenant_id: str) -> Dict[str, Any]:
    """Resumo completo para a tela /billing do frontend."""
    tenant = get_tenant(tenant_id)
    sub = get_tenant_subscription(tenant_id)
    ok, reason = tenant_is_active(tenant_id)
    users_count = count_tenant_users(tenant_id)

    return {
        "tenant": tenant,
        "subscription": sub,
        "is_active": ok,
        "status_reason": reason,
        "users_count": users_count,
        "stripe_enabled": stripe_enabled(),
        "publishable_key": STRIPE_PUBLISHABLE_KEY if stripe_enabled() else None,
        "plans": list_plans(active_only=True),
    }
