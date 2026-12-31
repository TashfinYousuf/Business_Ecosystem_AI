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
from typing import Any, Dict


_ENVIRONMENT = os.getenv("ENVIRONMENT", "development").strip().lower()
_SECRET_FROM_ENV = os.getenv("JWT_SECRET_KEY", "").strip()
_KNOWN_WEAK_SECRETS = {
    "tradewolf-os-super-secret-production-grade-key-2026",
    "tradewolf-super-secret-jwt-hmac-key-change-in-production",
    "tradewolf-super-secret-system-key-for-jwt-signing-2026",
    "changeme",
    "secret",
}

if _ENVIRONMENT in {"production", "staging"}:
    if len(_SECRET_FROM_ENV) < 32 or _SECRET_FROM_ENV in _KNOWN_WEAK_SECRETS:
        raise RuntimeError(
            "CRITICAL SECURITY BLOCK: production/staging requires JWT_SECRET_KEY "
            "with at least 32 non-default random characters."
        )
    SECRET_KEY = _SECRET_FROM_ENV
else:
    if _SECRET_FROM_ENV in _KNOWN_WEAK_SECRETS:
        _SECRET_FROM_ENV = ""
    # Local-only ephemeral fallback: tokens invalidate on restart; never hardcoded.
    SECRET_KEY = _SECRET_FROM_ENV or secrets.token_urlsafe(48)

JWT_ISSUER = os.getenv("JWT_ISSUER", "tradewolf-core-api").strip()
JWT_AUDIENCE = os.getenv("JWT_AUDIENCE", "tradewolf-clients").strip()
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
    if not user_id or not org_id:
        raise ValueError("user_id and org_id are required to issue an access token.")
    now = int(time.time())
    header = {"alg": "HS256", "typ": "JWT"}
    payload: Dict[str, Any] = {
        "user_id": user_id,
        "org_id": org_id,
        "role": role,
        "iss": JWT_ISSUER,
        "aud": JWT_AUDIENCE,
        "iat": now,
        "exp": now + TOKEN_EXPIRY_SECONDS,
    }

    header_b64 = _base64url_encode(json.dumps(header, separators=(",", ":")).encode("utf-8"))
    payload_b64 = _base64url_encode(json.dumps(payload, separators=(",", ":")).encode("utf-8"))
    signing_input = f"{header_b64}.{payload_b64}".encode("utf-8")

    signature = hmac.new(SECRET_KEY.encode("utf-8"), signing_input, hashlib.sha256).digest()
    sig_b64 = _base64url_encode(signature)

    return f"{header_b64}.{payload_b64}.{sig_b64}"


def decode_access_token(token: str) -> TokenPayload:
    """Validates HS256 header, constant-time HMAC signature, issuer/audience, and expiry."""
    if not token or not isinstance(token, str):
        raise ValueError("Missing or invalid token.")
    parts = token.split(".")
    if len(parts) != 3:
        raise ValueError("Malformed token format.")

    header_b64, payload_b64, sig_b64 = parts
    try:
        header = json.loads(_base64url_decode(header_b64).decode("utf-8"))
    except Exception as exc:
        raise ValueError("Malformed token header.") from exc

    if not isinstance(header, dict) or header.get("alg") != "HS256":
        raise ValueError("Unsupported or missing JWT algorithm; HS256 required.")

    signing_input = f"{header_b64}.{payload_b64}".encode("utf-8")
    expected_sig = hmac.new(SECRET_KEY.encode("utf-8"), signing_input, hashlib.sha256).digest()
    try:
        received_sig = _base64url_decode(sig_b64)
    except Exception as exc:
        raise ValueError("Malformed token signature encoding.") from exc

    if not hmac.compare_digest(expected_sig, received_sig):
        raise ValueError("Invalid cryptographic token signature.")

    try:
        payload = json.loads(_base64url_decode(payload_b64).decode("utf-8"))
    except Exception as exc:
        raise ValueError("Malformed token payload.") from exc

    if not isinstance(payload, dict):
        raise ValueError("Malformed token payload object.")

    exp = payload.get("exp")
    if not isinstance(exp, (int, float)) or int(exp) <= int(time.time()):
        raise ValueError("Token has expired.")

    if "iss" in payload and payload["iss"] != JWT_ISSUER:
        raise ValueError("Invalid token issuer.")
    if "aud" in payload and payload["aud"] != JWT_AUDIENCE:
        raise ValueError("Invalid token audience.")

    user_id = str(payload.get("user_id") or "").strip()
    org_id = str(payload.get("org_id") or "").strip()
    if not user_id or not org_id:
        raise ValueError("Token missing required subject or organization scope.")

    return TokenPayload(
        user_id=user_id,
        org_id=org_id,
        role=str(payload.get("role") or "VIEWER"),
        exp=int(exp),
    )
