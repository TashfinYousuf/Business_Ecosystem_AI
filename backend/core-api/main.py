"""
backend/core-api/main.py
Main entry point for Trade Wolf OS + AEGIS-X-SENTINEL Core API.
Includes GZip compression, TenantContextMiddleware, Platform Core, and Legacy Bridge routers.
"""

from __future__ import annotations

import logging
import os
import sys

CURRENT_DIR = os.path.dirname(os.path.abspath(__file__))
if CURRENT_DIR not in sys.path:
    sys.path.insert(0, CURRENT_DIR)

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.middleware.gzip import GZipMiddleware

from middleware.auth_middleware import TenantContextMiddleware
from routes.business_routes import router as business_router
from routes.platform_core_routes import (
    router as platform_core_router,
    legacy_bridge_router,
)

logging.basicConfig(level=logging.INFO, format="%(asctime)s [%(levelname)s] %(message)s")
logger = logging.getLogger("TradeWolfAPI")

app = FastAPI(
    title="Trade Wolf OS & AEGIS-X-SENTINEL API",
    description="Bangladesh-First, Global-Standard Modular Business Operating System",
    version="2.3.0",
)

# 1. Enable GZip Compression for ultra-fast API responses
app.add_middleware(GZipMiddleware, minimum_size=500)

# 2. Register Tenant Context & Authentication Middleware
app.add_middleware(TenantContextMiddleware)

# 3. Register CORS Middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://localhost:3001", "*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
    expose_headers=["X-Tenant-Context"],
)

# 4. Include Routers
app.include_router(business_router)
app.include_router(platform_core_router)
app.include_router(legacy_bridge_router)

try:
    from routes.legacy_ecosystem_routes import router as legacy_router
    app.include_router(legacy_router)
except ImportError:
    pass


@app.get("/healthz", tags=["System Status"])
async def health_check():
    """Public system heartbeat check."""
    return {
        "status": "ONLINE",
        "service": "Trade Wolf OS + AEGIS-X-SENTINEL",
        "engine_version": "2.3.0",
        "multi_tenancy": "ENFORCED",
        "aegis_baseline": "ACTIVE",
    }