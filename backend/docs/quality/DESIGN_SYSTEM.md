# TRADE WOLF OS — "PRECISION COMMERCE TERMINAL" DESIGN SYSTEM SPECIFICATION
**Standard:** Enterprise SaaS Product Design & World-Class Commerce Terminal  
**References:** Linear (speed & minimalism), Stripe (financial trust & typography), Ramp (corporate control), Shopify POS (merchant clarity), TradingView (high-density market telemetry).  
**Target Environment:** `frontend/web/` (Next.js 14 App Router, Tailwind CSS, TypeScript, React 18)

---

## 1. Design Philosophy & Aesthetic Foundation

Trade Wolf OS is engineered as a **Precision Commerce Operating Terminal** for Bangladeshi enterprises, traders, wholesalers, and retail operators. It eliminates the frivolous visual noise of generic AI dashboards in favor of:
- **Calm, High-Contrast Surfaces:** Deep charcoal-ash background (`#0b0d12`) with gunmetal card surfaces (`#12161f`) and hairline steel borders (`#222938`).
- **Mathematical Typography:** Dual-language hierarchy (English + Bengali) where all currency figures, quantities, timestamps, and margins use fixed-width tabular numerals (`tnum`) to eliminate layout jitter.
- **Micro-Interactions with Intent:** 150ms ease transitions, tactile button depress feedback (`active:scale-95`), and crisp status indicators.

---

## 2. Typography Token Architecture

### A. Font Families & Roles
| Role | Font Family | Variable / Import | Purpose |
|---|---|---|---|
| **Primary UI & Prose** | Plus Jakarta Sans / Inter | `--font-jakarta` | Navigation headers, form labels, tooltips, dialogs |
| **Bengali Script** | Hind Siliguri | `--font-bengali` | Bengali translation, invoice receipts, WhatsApp dues |
| **Financial Telemetry** | JetBrains Mono | `--font-jetbrains` | Currency figures (BDT), SKU quantities, percentages, TrxIDs |

### B. Tabular Numerals Requirement (`tnum`)
Every numeric data point rendered in Trade Wolf OS **MUST** use tabular numerals to guarantee vertical alignment in lists, tables, and invoice summaries:
```css
/* Enabled globally in globals.css */
.tnum,
.tabular-nums,
[data-tabular="true"] {
  font-variant-numeric: tabular-nums !important;
  font-feature-settings: "tnum" 1 !important;
}
```

---

## 3. Spatial Rhythm & Component Control Heights

Trade Wolf OS enforces standard control heights across all buttons, inputs, selects, and action bars:

```mermaid
flowchart LR
    A["Compact (36px / h-9)<br/>Data Tables, Filters, Inline Chips"] --> B["Default (40px / h-10)<br/>Form Inputs, Navigation Buttons, Search"]
    B --> C["Prominent (48px / h-12)<br/>Checkout CTA, Primary Auth, Scan Actions"]
```

- **Border Radius Scale:**
  - Micro / Badges: `rounded-md` (6px)
  - Controls / Inputs: `rounded-lg` to `rounded-xl` (8px - 12px)
  - Cards / Containers: `rounded-2xl` (16px)
  - Modals / Popovers: `rounded-3xl` (24px)

---

## 4. Color Palette & Tone System

```
Canvas Background:  #0b0d12 (Wolf Charcoal Ash)
Card Surface:       #12161f (Dark Gunmetal)
Elevated Surface:   #181d29 (Hover & Active state)
Hairline Border:    #222938 (Subtle Steel Border)
Text Primary:       #f1f5f9 (Slate 100)
Text Muted:         #8b95a5 (Cool Gray 400)

Status & Semantic Tokens:
- Sky Ice (#38bdf8):    Primary Action, Active Tab, Focus Rings
- Emerald (#10b981):    Verified Merchant, Paid Invoice, Positive Spread
- Rose (#f43f5e):       Quarantined Threat, Due Balance, High Volatility
- Amber (#f59e0b):      Pending Payment, Unverified Supplier, Warning
```

---

## 5. UI Component Library Standards

### 1. `Badge.tsx` (`components/ui/Badge.tsx`)
- Status indicators with optional pulsing dot.
- Sizes: `sm` (18px) and `md` (24px).
- Variants: `default`, `success`, `warning`, `danger`, `info`, `accent`, `outline`.

### 2. `Button.tsx` (`components/ui/Button.tsx`)
- Enforces strict control heights (`h-9`, `h-10`, `h-12`).
- Integrated `isLoading` spinner state with disabled interaction.
- Tactile feedback: `active:scale-95`.

### 3. `StatCard.tsx` (`components/ui/StatCard.tsx`)
- Dual-language labels (English primary + Bengali secondary).
- Forced `tabular-nums font-mono` for all values.
- Trend delta chips with directional arrows (`TrendingUp`, `TrendingDown`).

### 4. `DataTable.tsx` (`components/ui/DataTable.tsx`)
- Right-aligned columns automatically receive `font-mono tabular-nums`.
- Built-in empty state, search bar, and pagination.
- Hairline horizontal dividers (`divide-slate-850`).

### 5. `WorkflowBanner.tsx` (`components/ui/WorkflowBanner.tsx`)
- Contextual notification banner for onboarding steps, payment status, and lock banners.

---

## 6. Real-Time Telemetry & Data States

1. **Empty State:** Clean illustrated container with explicit call to action, never a broken empty card.
2. **Loading State:** Subtle shimmer skeleton loading matching exact card dimensions.
3. **Stale / Offline State:** Clearly labeled with `status: "ORACLE_OFFLINE"` or timestamped badge `"As of 10:45 AM (Cached)"`.
4. **Zero-Fabrication Guarantee:** When data is unavailable or zero, the system displays `৳ 0.00` or `N/A`, strictly banning random simulated numbers.

