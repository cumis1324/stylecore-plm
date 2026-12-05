# StyleCore PLM

**StyleCore PLM** is a production-ready, full-stack **Product Lifecycle Management (PLM)** web application for fashion and garment product development teams. It covers the complete journey of a garment style from concept to delivered bulk production: product master data, color/size variants with SKU generation, bill of materials with waste-adjusted costing, tech packs with version control, costing scenarios and supplier RFQs, approvals, quality & compliance tracking, sample management, purchase orders with WIP tracking, season line planning, and a self-service vendor portal for factories.

![StyleCore PLM dashboard](docs/screenshots/dashboard.png)

## Features

- **Role-based login** — session authentication with four roles (Admin, Merchandiser, Designer, Supplier) and seeded demo accounts.
- **Dashboard** — live KPIs (active styles, samples pending, overdue milestones, total unit-cost rollup), styles by lifecycle stage, highest-cost styles, overdue/upcoming milestones, recent activity.
- **Styles / Products** — full CRUD product master: style number, name, brand, season, category, lifecycle status (Concept → Development → Sample → Costing → Production → Completed), target/actual dates, target price. Search + filter by status and season.
- **Bill of Materials (BOM)** — multi-line BOM per style linked to the material library, with placement, quantity and price snapshot per line, plus **color/size scope and waste % per line**; line costs include the waste factor, the BOM can be filtered per colorway, and the full unit-cost rollup (materials + labor + overhead) shows margin vs. target price. Every BOM change bumps the BOM version and stores a snapshot.
- **Colors, Sizes & SKU Matrix** — per-style colorways (with swatch hex) and size runs generate a full variant matrix with auto-generated SKUs (e.g. `AN-2602-NVY-M`); individual SKUs can be activated/deactivated.
- **Material & Color Library** — CRUD for fabrics, trims, labels and packaging with composition, color, unit pricing and supplier links; materials in use by a BOM are protected from deletion. **CSV import** with a row-by-row validation report, and CSV export.
- **Tech Packs** — per-style printable specification sheet (construction details, care instructions, graded measurement table for sizes S/M/L with tolerances, BOM summary) with a built-in editor and a Print / Save-as-PDF view. **Versioned**: every save increments the tech pack version and stores a JSON snapshot in the version history.
- **Costing Scenarios** — multiple scenarios per style (supplier, material snapshot from the BOM, labor, overhead, freight, duty %, target margin) with automatic landed-cost and suggested-retail calculation and a side-by-side comparison table that highlights the lowest landed cost.
- **RFQs** — open a request for quotation on any style, collect supplier quotes (unit price, MOQ, lead time), compare them, and award the winning quote; RFQ status flows Open → Quotes Received → Awarded → Closed.
- **Approvals** — approval requests for styles, tech packs, samples and cost scenarios with approver role, step checklist, and Approve/Reject decisions with comments, visible on the style page.
- **Quality & Compliance** — track lab dips, strike-offs, test reports, inspections and CAPAs per style/supplier with status workflow, pass/fail results, due dates and overdue highlighting.
- **Sample Room** — sample requests per style (Proto, Fit, PP, SMS) with a full status workflow (Requested → In Production → Shipped → Received → Approved / Rejected), suppliers, due dates with overdue highlighting, and fitting comments.
- **Purchase Orders & WIP** — bulk POs per style/supplier with per-size quantity breakdowns, ex-factory and ship dates, status flow (Issued → In Production → QC → Shipped → Delivered), and factory WIP updates (stage, % complete, notes) with progress bars.
- **Line Plan** — season × brand assortment planning: target styles, target units and budget vs. actuals computed live from styles and purchase orders, with progress bars and variance.
- **Vendor Portal** — supplier accounts are linked to their company and see **only their own** samples, open RFQs (with quote submission) and purchase orders (with WIP posting). Access to all internal modules is blocked server-side for the Supplier role.
- **Suppliers** — CRUD supplier directory with country, contact details, 0–5 star rating, notes, and live counts of linked materials and samples.
- **Critical Path / Calendar** — milestones per style grouped into Overdue / Upcoming / Completed, with due-date highlighting and inline status updates.
- **Comments & Activity Log** — discussion threads on every style, plus an automatic audit trail: status changes, BOM edits, sample and milestone updates are logged with user and timestamp.
- **CSV Export** — one-click downloads for styles, materials, per-style BOM and purchase orders.

## Tech stack

| Layer | Technology |
|---|---|
| Framework | [Next.js 16](https://nextjs.org) (App Router, Server Actions) |
| Language | TypeScript |
| UI | React 19, Tailwind CSS 4 |
| Database | SQLite via [Prisma ORM](https://www.prisma.io) 6 — zero external DB setup |
| Auth | Signed session cookie (HMAC), passwords hashed with bcryptjs |

## Getting started

### Prerequisites

- Node.js 20+ and npm

### Setup

```bash
# 1. Install dependencies
npm install

# 2. Create your environment file
cp .env.example .env

# 3. Create the database and load the initial data
npx prisma migrate dev --name init
npm run db:seed

# 4. Start the development server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) and sign in with a demo account.

> Shortcut: `npm run db:setup` runs the migration and the seed in one go.

### Demo accounts

All accounts are seeded by `prisma/seed.js`:

| Role | Email | Password |
|---|---|---|
| Admin | `admin@stylecore.demo` | `admin123` |
| Merchandiser | `merch@stylecore.demo` | `merch123` |
| Designer | `design@stylecore.demo` | `design123` |
| Supplier | `supplier@stylecore.demo` | `supplier123` |

### Sample data

The seed loads realistic sample data for evaluation: 9 styles across 3 brands (ATELIER NOIR, STUDIO BASICS, NORDLYS), 14 materials, 4 suppliers (Indonesia, Bangladesh, China, Turkey), 38 BOM lines, 100 color/size variants with SKUs, 10 samples, 40 critical-path milestones, 3 costing scenarios, 2 RFQs with supplier quotes, 4 approval requests, 8 quality/compliance items, 4 purchase orders with WIP updates, and 6 season line plans — in mixed statuses, including overdue items so the dashboard and alerts are meaningful on first run. The supplier demo account is linked to PT Garment Indo Prima, so the vendor portal is populated on first login. The sample data can be removed and replaced with your team's real product data.

### Production build

```bash
npm run build
npm start
```

## Project structure

```
app/
  (app)/            Authenticated area (sidebar layout)
    page.tsx        Dashboard
    styles/         Style list, create/edit, detail (BOM v2, variants/SKUs, costing scenarios, RFQs, approvals, versions, samples, milestones, comments)
    styles/[id]/techpack/   Printable, versioned tech pack + editor
    materials/      Material & color library (CSV import/export)
    samples/        Sample room
    rfqs/           RFQ board + quote comparison / award per RFQ
    quality/        Quality & compliance (lab dips, strike-offs, tests, inspections, CAPA)
    orders/         Purchase orders + WIP tracking
    line-plan/      Season line plan vs. actuals
    portal/         Vendor portal (supplier role, own data only)
    suppliers/      Supplier directory
    calendar/       Critical path / milestones
  actions/          Server Actions (auth, styles, materials, suppliers, samples, milestones, variants, costing/RFQ, approvals, quality, orders, line plan, imports)
  api/export/       CSV export route handlers (styles, materials, BOM, purchase orders)
  login/            Sign-in page
components/         Sidebar (role-aware), shared UI primitives, forms
lib/                Prisma client, auth/session, constants, costing helpers, CSV + PO utilities
proxy.ts            Route guard: Supplier role is confined to the vendor portal
prisma/
  schema.prisma     Data model (User, Supplier, Material, Style, StyleColor, StyleSize, Variant, BomLine, TechPack, Measurement, Sample, Milestone, CostScenario, Rfq, RfqQuote, Approval, VersionHistory, QualityItem, PurchaseOrder, WipUpdate, LinePlan, Comment, Activity)
  seed.js           Initial accounts and sample dataset
```

## Screenshots

| Dashboard | Styles | Style detail & BOM |
|---|---|---|
| ![Dashboard](docs/screenshots/dashboard.png) | ![Styles](docs/screenshots/styles.png) | ![Style detail](docs/screenshots/style-detail.png) |

| Tech pack | Material library | Sample room |
|---|---|---|
| ![Tech pack](docs/screenshots/techpack.png) | ![Material library](docs/screenshots/materials.png) | ![Samples](docs/screenshots/samples.png) |

| Suppliers | Critical path | Sign in |
|---|---|---|
| ![Suppliers](docs/screenshots/suppliers.png) | ![Critical path](docs/screenshots/calendar.png) | ![Sign in](docs/screenshots/login.png) |

| Quality & compliance | Purchase orders & WIP | Line plan |
|---|---|---|
| ![Quality](docs/screenshots/quality.png) | ![Purchase orders](docs/screenshots/orders.png) | ![Line plan](docs/screenshots/line-plan.png) |

| RFQ quote comparison | Vendor portal (supplier view) |
|---|---|
| ![RFQ detail](docs/screenshots/rfq-detail.png) | ![Vendor portal](docs/screenshots/portal.png) |

## Roadmap

- Image uploads for styles and sample photos
- Email notifications for overdue milestones and RFQ deadlines
- Multi-currency costing with FX rates per season
- Barcode / QR labels per SKU for sample-room scanning
- PostgreSQL deployment option (swap the Prisma datasource)

## License

MIT
