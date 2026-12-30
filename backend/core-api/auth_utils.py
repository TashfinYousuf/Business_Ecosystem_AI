"""
backend/core-api/auth_utils.py
Cryptographic JWT utilities and security primitives for Trade Wolf OS authentication.
"""

from __future__ import annotations

import base64
import hashlib
import hmac
import json
import os
import secrets
import time
from dataclasses import dataclass
from typing import Any, Dict, Optional


_ENVIRONMENT = os.getenv("ENVIRONMENT", "development").strip().lower()
_SECRET_FROM_ENV = os.getenv("JWT_SECRET_KEY", "").strip()

if _ENVIRONMENT == "production":
    if len(_SECRET_FROM_ENV) < 32:
        raise RuntimeError(
            "CRITICAL SECURITY BLOCK: production requires JWT_SECRET_KEY "
            "with at least 32 characters; configure a unique random secret."
        )
    SECRET_KEY = _SECRET_FROM_ENV
else:
    # Local-only fallback: tokens intentionally become invalid after process restart.
    # Production must always inject a stable, externally managed secret.
    SECRET_KEY = _SECRET_FROM_ENV or secrets.token_urlsafe(48)

TOKEN_EXPIRY_SECONDS = 86400 * 7  # 7 days


@dataclass
class TokenPayload:
    user_id: str
    org_id: str
    role: str  # "OWNER", "MANAGER", "CASHIER"
    exp: int


def _base64url_encode(data: bytes) -> str:
    """Encodes bytes into a URL-safe Base64 string without padding."""
    return base64.urlsafe_b64encode(data).decode("utf-8").rstrip("=")


def _base64url_decode(data: str) -> bytes:
    """Decodes a URL-safe Base64 string adding back necessary padding."""
    padding = "=" * (4 - (len(data) % 4)) if len(data) % 4 != 0 else ""
    return base64.urlsafe_b64decode(data + padding)


def create_access_token(user_id: str, org_id: str, role: str = "OWNER") -> str:
    """Creates an HS256-signed JWT token using the configured signing secret."""
    header = {"alg": "HS256", "typ": "JWT"}
    payload = {
        "user_id": user_id,
        "org_id": org_id,
        "role": role,
        "exp": int(time.time()) + TOKEN_EXPIRY_SECONDS,
    }

    header_b64 = _base64url_encode(json.dumps(header).encode("utf-8"))
    payload_b64 = _base64url_encode(json.dumps(payload).encode("utf-8"))
    signing_input = f"{header_b64}.{payload_b64}".encode("utf-8")

    signature = hmac.new(SECRET_KEY.encode("utf-8"), signing_input, hashlib.sha256).digest()
    sig_b64 = _base64url_encode(signature)

    return f"{header_b64}.{payload_b64}.{sig_b64}"


def decode_access_token(token: str) -> TokenPayload:
    """Validates token structure, signature and expiry; raises ValueError on failure."""
    parts = token.split(".")
    if len(parts) != 3:
        raise ValueError("Malformed token format.")

    header_b64, payload_b64, sig_b64 = parts
    signing_input = f"{header_b64}.{payload_b64}".encode("utf-8")

    expected_sig = hmac.new(SECRET_KEY.encode("utf-8"), signing_input, hashlib.sha256).digest()
    received_sig = _base64url_decode(sig_b64)

    if not hmac.compare_digest(expected_sig, received_sig):
        raise ValueError("Invalid cryptographic token signature.")

    payload = json.loads(_base64url_decode(payload_b64).decode("utf-8"))

    if payload.get("exp", 0) < int(time.time()):
        raise ValueError("Token has expired.")

    return TokenPayload(
        user_id=payload["user_id"],
        org_id=payload["org_id"],
        role=payload.get("role", "OWNER"),
        exp=payload["exp"],
    )
