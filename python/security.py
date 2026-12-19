#!/usr/bin/env python3
"""
Segurança — AutoGestão SaaS
Hash de senhas (bcrypt), verificação compatível com legado em texto puro,
migração automática no login e helpers de sanitização.
"""

from __future__ import annotations

import re
from typing import Optional, Tuple

try:
    import bcrypt
    HAS_BCRYPT = True
except ImportError:
    HAS_BCRYPT = False


# Prefixo padrão dos hashes bcrypt
_BCRYPT_PREFIXES = (b"$2a$", b"$2b$", b"$2y$", "$2a$", "$2b$", "$2y$")


def hash_password(plain: str) -> str:
    """Gera hash bcrypt da senha. Se bcrypt não estiver instalado, retorna o texto (dev only)."""
    if not plain:
        raise ValueError("Senha vazia")
    if not HAS_BCRYPT:
        return plain
    salt = bcrypt.gensalt(rounds=12)
    return bcrypt.hashpw(plain.encode("utf-8"), salt).decode("utf-8")


def is_hashed(value: Optional[str]) -> bool:
    if not value:
        return False
    if isinstance(value, bytes):
        return value.startswith(_BCRYPT_PREFIXES[:3])
    return any(value.startswith(p) for p in ("$2a$", "$2b$", "$2y$"))


def verify_password(plain: str, stored: Optional[str]) -> Tuple[bool, bool]:
    """
    Verifica senha.
    Retorna (ok, needs_rehash).
    - ok=True se a senha confere
    - needs_rehash=True se estava em texto puro e deve ser migrada para bcrypt
    """
    if not plain or stored is None:
        return False, False

    stored_str = stored if isinstance(stored, str) else stored.decode("utf-8", errors="ignore")

    if is_hashed(stored_str):
        if not HAS_BCRYPT:
            return False, False
        try:
            ok = bcrypt.checkpw(plain.encode("utf-8"), stored_str.encode("utf-8"))
            return ok, False
        except Exception:
            return False, False

    # Legado: texto puro
    if plain == stored_str:
        return True, True  # confere, mas precisa rehash
    return False, False


def migrate_password_if_needed(user_id: str, plain: str, stored: str, conn=None) -> Optional[str]:
    """
    Se a senha estava em texto puro e confere, grava o hash bcrypt.
    Retorna o novo hash ou None.
    """
    ok, needs_rehash = verify_password(plain, stored)
    if not ok or not needs_rehash:
        return None
    if not HAS_BCRYPT:
        return None

    new_hash = hash_password(plain)
    close = False
    if conn is None:
        from db import get_connection
        conn = get_connection()
        close = True
    try:
        conn.execute("UPDATE users SET password = ? WHERE id = ?", (new_hash, user_id))
        conn.commit()
    finally:
        if close:
            conn.close()
    return new_hash


def validate_password_strength(password: str) -> Tuple[bool, str]:
    """Validação mínima de força de senha."""
    if not password or len(password) < 6:
        return False, "Senha deve ter no mínimo 6 caracteres"
    if len(password) > 128:
        return False, "Senha muito longa"
    return True, "ok"


def sanitize_email(email: str) -> str:
    return (email or "").strip().lower()


_SLUG_RE = re.compile(r"[^a-z0-9]+")


def slugify(text: str) -> str:
    t = (text or "").strip().lower()
    t = _SLUG_RE.sub("-", t).strip("-")
    return t[:64] or "tenant"
