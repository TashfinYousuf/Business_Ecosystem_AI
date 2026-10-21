"""
backend/core-api/domain/wolf_pack_network.py
Phase 10: B2B Commerce Operating Network & 'Wolf Pack' Group Buying Engine.
Implements verified buyer pools, MOQ thresholds, escrow deposit validation,
privacy-preserving demand aggregation, and supplier quotation matching.
"""

from __future__ import annotations

import uuid
from dataclasses import dataclass, field
from datetime import datetime, timezone
from typing import Any, Dict, List, Optional


@dataclass
class WolfPackCommitment:
    commitment_id: str
    buyer_org_id: str
    buyer_masked_alias: str  # Preserves buyer privacy from competitors in the same pool
    quantity: int
    deposit_paid_bdt: float
    committed_at: str


@dataclass
class SupplierQuotation:
    quote_id: str
    supplier_org_id: str
    supplier_name: str
    verified_badge: bool
    trust_score: float
    offered_unit_price_bdt: float
    delivery_lead_days: int
    submitted_at: str


@dataclass
class WolfPackPool:
    pool_id: str
    title_en: str
    title_bn: str
    product_sku: str
    category: str
    unit_name: str
    standard_wholesale_price_bdt: float
    target_wolf_pack_price_bdt: float
    moq_target_units: int
    escrow_deposit_ratio: float  # e.g., 0.10 (10% refundable escrow deposit required)
    status: str  # "OPEN_POOLING", "MOQ_REACHED_RFQ_ACTIVE", "LOCKED_IN_ESCROW", "DISPUTED"
    commitments: List[WolfPackCommitment] = field(default_factory=list)
    quotations: List[SupplierQuotation] = field(default_factory=list)
    created_at: str = field(default_factory=lambda: datetime.now(timezone.utc).isoformat())

    @property
    def current_pooled_units(self) -> int:
        return sum(c.quantity for c in self.commitments)

    @property
    def moq_progress_pct(self) -> float:
        if self.moq_target_units <= 0:
            return 100.0
        return round(min(100.0, (self.current_pooled_units / self.moq_target_units) * 100.0), 1)


class WolfPackNetworkEngine:
    """
    Manages B2B Group Buying Pools (Wolf Packs), Verified Supplier RFQs,
    Escrow Deposit enforcement, and Privacy-Preserving Trust Signals.
    """

    def __init__(self):
        self._pools: Dict[str, WolfPackPool] = {}
        self._verified_orgs: Dict[str, Dict[str, Any]] = {}
        self._disputes: List[Dict[str, Any]] = []
        self._seed_default_pools()

    def _seed_default_pools(self) -> None:
        """Seeds initial verified regional wholesale group-buying pools."""
        pool_1 = WolfPackPool(
            pool_id="wp-edible-oil-5l",
            title_en="Fresh / Teer Soybean Oil 5L Carton (Group Import Lot)",
            title_bn="সয়াবিন তেল ৫ লিটার কার্টন (সম্মিলিত পাইকারি লট)",
            product_sku="SKU-OIL-5L-CTN",
            category="FMCG & Grocery",
            unit_name="Carton (4x5L)",
            standard_wholesale_price_bdt=3280.0,
            target_wolf_pack_price_bdt=3090.0,
            moq_target_units=500,
            escrow_deposit_ratio=0.10,
            status="OPEN_POOLING",
        )
        pool_1.commitments.append(
            WolfPackCommitment(
                commitment_id="c-101",
                buyer_org_id="org-demo-1",
                buyer_masked_alias="Verified Retailer #A82 (Dhaka)",
                quantity=180,
                deposit_paid_bdt=55620.0,
                committed_at=datetime.now(timezone.utc).isoformat(),
            )
        )
        pool_1.commitments.append(
            WolfPackCommitment(
                commitment_id="c-102",
                buyer_org_id="org-demo-2",
                buyer_masked_alias="Verified Wholesaler #B19 (Cumilla)",
                quantity=170,
                deposit_paid_bdt=52530.0,
                committed_at=datetime.now(timezone.utc).isoformat(),
            )
        )
        pool_1.quotations.append(
            SupplierQuotation(
                quote_id="q-501",
                supplier_org_id="sup-meghna-group",
                supplier_name="Meghna Edible Oils Distribution Hub",
                verified_badge=True,
                trust_score=96.5,
                offered_unit_price_bdt=3085.0,
                delivery_lead_days=3,
                submitted_at=datetime.now(timezone.utc).isoformat(),
            )
        )

        pool_2 = WolfPackPool(
            pool_id="wp-miniket-rice-50kg",
            title_en="Premium Kushtia Miniket Rice 50kg Sack (Mill Direct)",
            title_bn="কুষ্টিয়া প্রিমিয়াম মিনিকেট চাল ৫০ কেজি বস্তা (মিল ডিরেক্ট)",
            product_sku="SKU-RICE-MNK-50",
            category="Grains & Staples",
            unit_name="Sack (50kg)",
            standard_wholesale_price_bdt=3650.0,
            target_wolf_pack_price_bdt=3420.0,
            moq_target_units=1000,
            escrow_deposit_ratio=0.10,
            status="OPEN_POOLING",
        )
        pool_2.commitments.append(
            WolfPackCommitment(
                commitment_id="c-201",
                buyer_org_id="org-demo-3",
                buyer_masked_alias="Verified Aratdar #C44 (Chattogram)",
                quantity=820,
                deposit_paid_bdt=280440.0,
                committed_at=datetime.now(timezone.utc).isoformat(),
            )
        )

        self._pools[pool_1.pool_id] = pool_1
        self._pools[pool_2.pool_id] = pool_2

        # Seed verified organizations
        self._verified_orgs["org-verified-buyer"] = {"kyc_verified": True, "region": "Dhaka", "consent_trust_share": True}
        self._verified_orgs["sup-verified-titan"] = {"kyc_verified": True, "trust_score": 95.0, "consent_trust_share": True}

    def verify_organization_kyc(self, org_id: str, region: str = "Bangladesh", consent_trust_share: bool = True) -> None:
        """Marks an organization as KYC-verified for B2B Wolf Pack participation."""
        self._verified_orgs[org_id] = {
            "kyc_verified": True,
            "region": region,
            "consent_trust_share": consent_trust_share,
        }

    def join_wolf_pack_pool(
        self,
        pool_id: str,
        buyer_org_id: str,
        quantity: int,
        escrow_deposit_bdt: float,
    ) -> Dict[str, Any]:
        """
        Enforces Master Plan Section 8 Group Buying Rules:
        1. Buyer must be KYC verified.
        2. Quantity must be positive.
        3. Minimum required escrow deposit must be paid upfront.
        4. Buyer identity is masked in public pool view so competitors cannot spy on private ledgers.
        """
        if pool_id not in self._pools:
            raise KeyError(f"Wolf Pack pool '{pool_id}' not found.")

        org_meta = self._verified_orgs.get(buyer_org_id)
        if not org_meta or not org_meta.get("kyc_verified"):
            raise PermissionError("Unverified buyer organization: KYC verification required before joining Wolf Pack.")

        if quantity <= 0:
            raise ValueError("Order quantity must be greater than zero.")

        pool = self._pools[pool_id]
        required_deposit = round(quantity * pool.target_wolf_pack_price_bdt * pool.escrow_deposit_ratio, 2)
        if escrow_deposit_bdt < required_deposit:
            raise ValueError(
                f"Insufficient escrow deposit: Required at least ৳{required_deposit:,.2f} "
                f"({int(pool.escrow_deposit_ratio * 100)}% of pooled value), provided ৳{escrow_deposit_bdt:,.2f}."
            )

        masked_alias = f"Verified Partner #{buyer_org_id[-4:].upper()} ({org_meta.get('region', 'BD')})"
        commitment = WolfPackCommitment(
            commitment_id=f"c-{uuid.uuid4().hex[:6]}",
            buyer_org_id=buyer_org_id,
            buyer_masked_alias=masked_alias,
            quantity=quantity,
            deposit_paid_bdt=escrow_deposit_bdt,
            committed_at=datetime.now(timezone.utc).isoformat(),
        )
        pool.commitments.append(commitment)

        if pool.current_pooled_units >= pool.moq_target_units and pool.status == "OPEN_POOLING":
            pool.status = "MOQ_REACHED_RFQ_ACTIVE"

        savings_per_unit = pool.standard_wholesale_price_bdt - pool.target_wolf_pack_price_bdt
        return {
            "pool_id": pool.pool_id,
            "commitment_id": commitment.commitment_id,
            "masked_identity": masked_alias,
            "committed_quantity": quantity,
            "total_pooled_units": pool.current_pooled_units,
            "moq_target_units": pool.moq_target_units,
            "moq_progress_pct": pool.moq_progress_pct,
            "pool_status": pool.status,
            "estimated_buyer_savings_bdt": round(savings_per_unit * quantity, 2),
        }

    def list_public_pools(self) -> List[Dict[str, Any]]:
        """
        Returns all active Wolf Pack pools with privacy-masked commitments
        (never exposes raw buyer_org_id to other tenants).
        """
        result = []
        for pool in self._pools.values():
            result.append({
                "pool_id": pool.pool_id,
                "title_en": pool.title_en,
                "title_bn": pool.title_bn,
                "product_sku": pool.product_sku,
                "category": pool.category,
                "unit_name": pool.unit_name,
                "standard_wholesale_price_bdt": pool.standard_wholesale_price_bdt,
                "target_wolf_pack_price_bdt": pool.target_wolf_pack_price_bdt,
                "unit_savings_bdt": round(pool.standard_wholesale_price_bdt - pool.target_wolf_pack_price_bdt, 2),
                "moq_target_units": pool.moq_target_units,
                "current_pooled_units": pool.current_pooled_units,
                "moq_progress_pct": pool.moq_progress_pct,
                "participant_count": len(pool.commitments),
                "status": pool.status,
                "participants_masked": [
                    {"alias": c.buyer_masked_alias, "quantity": c.quantity}
                    for c in pool.commitments
                ],
                "verified_quotes": [
                    {
                        "quote_id": q.quote_id,
                        "supplier_name": q.supplier_name,
                        "trust_score": q.trust_score,
                        "offered_unit_price_bdt": q.offered_unit_price_bdt,
                        "delivery_lead_days": q.delivery_lead_days,
                    }
                    for q in pool.quotations
                ],
            })
        return result

    def raise_escrow_dispute(self, pool_id: str, buyer_org_id: str, reason: str) -> Dict[str, Any]:
        """Freezes escrow release and logs formal trade dispute for arbitration."""
        if pool_id not in self._pools:
            raise KeyError("Pool not found.")
        pool = self._pools[pool_id]
        pool.status = "DISPUTED"
        dispute_record = {
            "dispute_id": f"dsp-{uuid.uuid4().hex[:6]}",
            "pool_id": pool_id,
            "buyer_org_id": buyer_org_id,
            "reason": reason,
            "escrow_frozen": True,
            "created_at": datetime.now(timezone.utc).isoformat(),
        }
        self._disputes.append(dispute_record)
        return dispute_record