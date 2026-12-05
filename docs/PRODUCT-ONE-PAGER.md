# StyleCore PLM

## Product development for fashion and garment teams — without the spreadsheet chaos.

---

## The Problem

Most SME fashion and garment teams still develop products in spreadsheets, email threads, and chat messages. The result is predictable:

- **No single source of truth.** The BOM lives in one spreadsheet, costs in another, fit comments in an email nobody can find. Nobody knows which version is current.
- **Costs discovered too late.** Material waste, freight, and duty are estimated — or forgotten — so margin problems surface at production, when they are most expensive to fix.
- **Samples and deadlines slip silently.** Proto, fit, and PP rounds are tracked from memory. Overdue milestones are noticed after the ex-factory date is already at risk.
- **Suppliers work in the dark — or see too much.** Factories are chased by email for quotes and WIP updates, while shared folders expose internal costing to everyone.
- **Enterprise PLM is out of reach.** Legacy enterprise suites are priced and implemented for global corporations: long rollouts, per-module licensing, and budgets SME teams simply do not have.

Teams do not lack effort. They lack one system built for how garment development actually works — at a price they can actually pay.

---

## The Solution

**StyleCore PLM** is a complete, multi-tenant Product Lifecycle Management web application for fashion and garment teams. It manages a style from concept to completed bulk production in one workspace:

**Concept → Development → Sample → Costing → Production → Completed**

Every style carries its product master data, BOM, tech pack, variants and SKUs, samples, costing scenarios, supplier quotes, approvals, quality checks, purchase orders, and full change history — together, current, and visible to exactly the people who should see them. Suppliers join through a secure vendor portal and see only their own work.

Deploy it fast, self-host it with Docker, and start with your real season — no long implementation project.

---

## Key Features

### Product Development Core

- **Styles & lifecycle management** — product master with brand, season, category, target price, and a six-stage lifecycle
- **BOM with waste % and automatic cost rollup** — waste-adjusted material costs plus labor and overhead, with live margin vs. target price; every change versioned
- **Variants & SKU matrix** — colorways × sizes generate SKUs automatically (e.g. `AN-2602-NVY-M`), with per-SKU activation
- **Tech packs** — construction, care, and graded measurements with tolerances, in a printable / PDF view, fully versioned
- **Material & color library** — fabrics, trims, labels, and packaging with composition, pricing, supplier links, and CSV import/export

### Sampling, Costing & Sourcing

- **Samples workflow** — Proto / Fit / PP / SMS rounds with a full status flow, due-date and overdue highlighting, photos, and fitting comments
- **Costing scenarios** — multiple scenarios per style with landed-cost and suggested-retail calculation, compared side by side
- **RFQ & award** — request quotes, collect unit price / MOQ / lead time from suppliers, compare, and award the winner
- **Suppliers directory** — contacts, country, ratings, and live linked activity

### Production & Quality

- **Purchase orders & WIP tracking** — per-size quantity breakdowns, ex-factory and ship dates, and factory WIP updates with progress bars
- **Material orders** — fabric and trim orders with partial-receiving flow
- **Quality & compliance** — lab dips, strike-offs, test reports, inspections, and CAPA with pass/fail results and due dates
- **Critical path calendar** — every milestone grouped into Overdue / Upcoming / Completed
- **Line planning** — season targets for styles, units, and budget vs. live actuals
- **Visual boards** — drag-and-drop range boards by lifecycle stage for range reviews

### Collaboration & Control

- **Approvals with workflow templates** — multi-step approvals for styles, tech packs, samples, and cost scenarios
- **Comments, activity log & audit trail** — every discussion and change recorded with user and timestamp
- **Inbox & notifications** — approvals, sample changes, new quotes, and overdue milestones in one personal queue
- **Bulk actions & style duplication** — mass status changes and deep-copy of proven styles, BOM, and tech packs
- **File & photo uploads, packaging & artwork proofing** — galleries on the style, versioned artwork proofs

### Platform, Sustainability & Integration

- **Multi-tenant & secure** — strict organization isolation enforced server-side, self-service registration, granular role × module permissions (Admin / Merchandiser / Designer / Supplier × None / View / Edit), password policy and account lockout
- **Vendor portal** — suppliers see only their own samples, RFQs, and orders, enforced server-side — and submit quotes and WIP directly
- **Sustainability & Digital Product Passport** — BOM-weighted eco score and estimated CO2e per style, plus a QR-code passport page with composition, footprint, care, and supply-chain countries
- **Multi-currency** — USD base with maintained FX rates and per-user display currency
- **Report builder, CSV import/export & REST API v1** — ad-hoc reports, bulk data exchange, and API-key-authenticated integration endpoints for styles, materials, suppliers, and purchase orders
- **Your branding** — organization name, logo, brand color, and timezone
- **Backup & restore and Docker deployment** — in-app JSON export/import per organization, plus a production Docker stack with PostgreSQL

---

## Who It's For

- **SME fashion brands** building seasonal collections with small, busy product teams
- **Garment manufacturers** managing development and production for multiple customers
- **Private-label and sourcing teams** coordinating samples, quotes, and orders across factories

In short: professional garment teams who need a real PLM workflow and have been **priced out of enterprise PLM suites** — or are outgrowing spreadsheets but cannot justify an enterprise rollout.

---

## Pricing

All plans include **all core modules** — no per-module fees. Limits apply to users and styles only.

| Plan | Price / month | Users | Styles | Best for |
|---|---|---|---|---|
| **Starter** | **Rp 499.000** (~US$29) | 3 | 25 | Small teams starting structured product development |
| **Growth** | **Rp 1.499.000** (~US$89) | 15 | 200 | Growing brands and manufacturers running full seasons |
| **Enterprise** | **Rp 4.999.000** (~US$299) | Unlimited | Unlimited | Multi-brand / high-volume operations — includes priority support |

*Prices in Indonesian Rupiah; USD figures are approximate. Plan upgrades are handled by upgrade request, reviewed by the StyleCore team — no online payment required to get started.*

---

## Why StyleCore vs. Enterprise PLM

|  | **StyleCore PLM** | **Enterprise PLM suites** |
|---|---|---|
| **Workflow coverage** | Full core PLM workflow: styles, BOM, tech packs, samples, costing, RFQ, approvals, quality, POs/WIP, line planning | Full workflow, often split across separately licensed modules |
| **Pricing** | SME pricing from Rp 499.000 / month, all modules included, no per-module fees | Enterprise licensing budgets, typically far above SME range |
| **Deployment** | Fast, self-hosted deployment with Docker and PostgreSQL; self-service organization registration and guided onboarding | Long implementation and rollout projects |
| **Supplier access** | Vendor portal included, scoped server-side to each supplier's own data | Often an add-on or separate supplier module |
| **Fit** | Built for fashion and garment development workflows specifically | Broad manufacturing platforms adapted to apparel |

StyleCore does not claim to replace every capability of a global enterprise suite. It delivers the complete core workflow garment teams use every day — at SME pricing, on a timeline SME teams can accept.

---

## Get Started

1. **Start with a workspace** — register your organization, follow the guided onboarding, and invite your team.
2. **Load your season** — import your material library by CSV, create your first styles, and bring suppliers into the portal.
3. **Run development in one place** — samples, costs, quotes, approvals, and orders, all tracked to delivery.

**Start with a workspace today — or contact the StyleCore team to discuss the Enterprise plan and priority support.**

---

*StyleCore PLM — the complete garment product lifecycle, from concept to completed production, in one workspace your whole team and your factories can actually use.*
