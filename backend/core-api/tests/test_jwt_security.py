import base64
import json
import os
import subprocess
import sys
import time
from pathlib import Path

import pytest

CORE_API_DIR = Path(__file__).resolve().parents[1]
if str(CORE_API_DIR) not in sys.path:
    sys.path.insert(0, str(CORE_API_DIR))

import auth_utils  # noqa: E402


def test_valid_hs256_token_roundtrip():
    token = auth_utils.create_access_token("user-1", "org-1", role="MANAGER")
    decoded = auth_utils.decode_access_token(token)
    assert decoded.user_id == "user-1"
    assert decoded.org_id == "org-1"
    assert decoded.role == "MANAGER"
    assert decoded.exp > int(time.time())


def test_rejects_missing_and_malformed_tokens():
    for bad in ["", "not-a-jwt", "a.b", "a.b.c.d", "!!!.@@@.###"]:
        with pytest.raises(ValueError):
            auth_utils.decode_access_token(bad)


def test_rejects_forged_signature_and_tampered_org_id():
    token = auth_utils.create_access_token("user-1", "org-1", role="CASHIER")
    h, p, s = token.split(".")
    tampered_payload = json.loads(auth_utils._base64url_decode(p).decode("utf-8"))
    tampered_payload["org_id"] = "org-2"
    tampered_payload["role"] = "OWNER"
    p2 = auth_utils._base64url_encode(json.dumps(tampered_payload).encode("utf-8"))
    with pytest.raises(ValueError, match="signature"):
        auth_utils.decode_access_token(f"{h}.{p2}.{s}")


def test_rejects_alg_none_header():
    h = base64.urlsafe_b64encode(json.dumps({"alg": "none", "typ": "JWT"}).encode()).decode().rstrip("=")
    p = base64.urlsafe_b64encode(
        json.dumps({"user_id": "u1", "org_id": "o1", "exp": int(time.time()) + 3600}).encode()
    ).decode().rstrip("=")
    with pytest.raises(ValueError, match="HS256"):
        auth_utils.decode_access_token(f"{h}.{p}.")


def test_rejects_expired_token(monkeypatch):
    monkeypatch.setattr(auth_utils, "TOKEN_EXPIRY_SECONDS", -10)
    token = auth_utils.create_access_token("user-1", "org-1", role="OWNER")
    with pytest.raises(ValueError, match="expired"):
        auth_utils.decode_access_token(token)


def test_production_fails_closed_without_strong_secret():
    env = {**os.environ, "ENVIRONMENT": "production", "JWT_SECRET_KEY": ""}
    proc = subprocess.run(
        [sys.executable, "-c", f"import sys; sys.path.insert(0, {str(CORE_API_DIR)!r}); import auth_utils"],
        env=env,
        capture_output=True,
        text=True,
    )
    assert proc.returncode != 0
    assert "CRITICAL SECURITY BLOCK" in proc.stderr
