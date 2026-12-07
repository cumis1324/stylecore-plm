# StyleCore PLM

**StyleCore PLM** is an enterprise-grade, multi-tenant **Product Lifecycle Management (PLM)** web application for fashion and garment product development teams. It covers the complete journey of a garment style from concept to delivered bulk production: product master data, color/size variants with SKU generation, bill of materials with waste-adjusted costing, tech packs with version control, costing scenarios and supplier RFQs, approvals, quality & compliance tracking, sample management, purchase orders with WIP tracking, season line planning, and a self-service vendor portal for factories.

![StyleCore PLM dashboard](docs/screenshots/dashboard.png)

> **New in V5 — commercial readiness:** a public [landing page](#landing-page--pricing) and pricing page, a guided onboarding wizard, subscription plans with enforced limits and manual upgrade requests, tenant branding (logo, brand color, timezone), a full [user guide](docs/USER-GUIDE.md) and a [product one-pager](docs/PRODUCT-ONE-PAGER.md) for sales.

## Features

- **Multi-Tenant Organizations** — every account belongs to an organization (workspace); all product data is isolated per organization and enforced server-side on every query. Self-service registration at `/register` creates a new organization with its own admin and a guided onboarding checklist; no cross-organization access is possible, including by direct URL.
- **Role-Based Access & Granular Permissions** — four roles (Admin, Merchandiser, Designer, Supplier) plus an admin-editable permission matrix: per role × module (Styles, Materials, Samples, Suppliers, Orders, Quality, Boards, Reports, Settings) × level (None / View / Edit), enforced in pages and server actions.
- **User Administration** — admins create/invite users, link supplier accounts to their company, deactivate/reactivate accounts and reset passwords from `/settings/users`.
- **Audit Log** — sign-ins, user administration, data changes, approvals, backup/restore and more are written to an audit trail with user and timestamp; admins review and filter it at `/settings/audit`.
- **Backup & Restore** — admins export the full organization dataset as JSON at `/settings/backup` and restore it (transactional, with foreign-key remapping) from the same page.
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
- **File & Image Uploads** — upload style photos, sample photos and document attachments (images, PDF, CSV, Office; max 5 MB, type-validated server-side). Files are stored under `public/uploads/` and shown as galleries on the style page and sample rows, with delete support.
- **My Tasks Inbox & Notifications** — an in-app notification center: approval requests for your role, sample status changes, new RFQ quotes and overdue milestones (detected automatically when the inbox/dashboard loads) land in `/inbox`, with an unread badge in the sidebar and mark-read / mark-all-read.
- **Bulk & Mass Actions** — checkbox multi-select on the styles list for bulk lifecycle-status changes, archive/unarchive and delete; **duplicate style** deep-copies a style (BOM, colors/sizes/SKUs, tech pack) as a template for a new style.
- **Visual Boards** — season/brand range boards at `/boards`: styles appear as cards (photo, style number, unit cost, target price) in columns per lifecycle stage; drag-and-drop moves a card between stages and updates the style's status.
- **Material Purchase Orders** — order fabrics/trims from suppliers at `/material-orders` with quantities, expected dates and a Draft → Ordered → Partially Received → Received flow; receiving updates the received quantity and status automatically.
- **Packaging & Artwork** — per-style packaging items (main label, hangtag, polybag, carton, care label) with artwork proof cycles: versioned proofs (Draft → In Proof → Approved / Changes Requested) and a comment log per item.
- **Sustainability & Digital Product Passport** — materials carry an eco score (0–100), certifications and a carbon factor; each style shows a BOM-weighted sustainability score and estimated CO2e per unit. The **DPP page** (`/dpp/[styleId]`) presents composition, footprint, care and supply-chain countries with a scannable QR code.
- **Multi-Currency Costing** — admin-maintained FX rates (USD base; EUR, GBP, CNY, IDR) on `/settings`; style costing and scenario totals can be displayed converted in a selectable currency (choice persists in a cookie).
- **Workflow Templates** — admins define ordered approval steps per entity type (style, tech pack, sample, cost scenario) on `/settings`; new approvals follow the template step-by-step — only the current step can be decided, approving advances to the next.
- **Reports & Configurable Dashboard** — `/reports` is a report builder (entity, columns, status filter) with on-screen results and CSV download; the dashboard's KPI/chart blocks can be shown or hidden per user (saved preferences).
- **REST API v1** — JSON API for styles, materials, suppliers and purchase orders with API-key auth and pagination (see below).
- **Public Landing & Pricing Pages** — anonymous visitors at `/` see a product landing page (value proposition, feature grid, screenshots, workflow, plan teaser); signed-in users get their dashboard at the same URL. `/pricing` compares the three plans against the limits the app actually enforces.
- **Onboarding Wizard** — `/onboarding` guides a fresh workspace through setup (organization profile, first supplier, material, style, sample, invite a teammate) with completion detected from real data; a progress card shows on the dashboard until 100% (dismissible).
- **Plans, Limits & Billing** — every organization runs on a plan (Starter / Growth / Enterprise). User and style limits are enforced server-side with clear upgrade messages — never a crash. `/settings/billing` shows the current plan, live usage vs. limits, a plan comparison, and a manual upgrade-request flow (requests are reviewed and activated by the StyleCore team; **no payment is processed in the app**).
- **Tenant Branding** — `/settings/organization`: organization name, industry, country, website, timezone, a brand color applied as the sidebar accent (CSS variable), and a logo upload shown in the sidebar.
- **User Guide (in-app)** — `/guide` summarizes the essentials and links the complete [User Guide](docs/USER-GUIDE.md).
- **Sample Measurement Evaluation** — enter actual measurements per tech-pack point on a sample; the app compares each point against spec ± tolerance, marks PASS/FAIL per point, and rolls up an overall measurement result shown on the sample.
- **Email Notifications** — notifications (approvals, sample status, mentions, plan upgrades) are mirrored to email via SMTP when `SMTP_*` is configured in the environment; without SMTP they stay in-app only.
- **Two-Factor Authentication** — TOTP authenticator-app 2FA, self-service enrollment with QR at `/settings/security`; login asks for the code when enabled.
- **Google Sign-In** — optional "Continue with Google" (OIDC) when `GOOGLE_CLIENT_ID`/`GOOGLE_CLIENT_SECRET` are configured; matches existing accounts by email, no auto-provisioning.
- **Per-Organization API Keys & Webhooks** — admins manage multiple API keys per organization (hashed at rest, shown once) and webhooks for `style.created`, `style.status_changed`, `sample.status_changed`, `po.created` — HMAC-signed deliveries with a delivery log, managed at `/settings/api`.
- **OpenAPI Documentation** — machine-readable spec at `/api/openapi.json` and a browsable endpoint reference at `/api-docs`.
- **Global Search** — the header search finds styles, materials, suppliers, samples and purchase orders across your organization with grouped results at `/search`.
- **@Mentions** — mentioning a teammate in a style comment notifies them in their inbox; mentions render highlighted.
- **iCal Export** — subscribe to your critical path: `/api/calendar.ics` exports all milestones as an iCalendar feed.
- **Styles CSV Import** — bulk-create styles from CSV with a per-row validation report (duplicates, invalid values, plan-limit aware), alongside the materials import.
- **Tech Pack Excel Export** — one-click `.xlsx` tech pack (Style Info, BOM, Measurements sheets) next to the print/PDF view.
- **Supplier Scorecards** — each supplier gets a live composite score from on-time samples, quality pass rate, PO delivery performance and rating.
- **Season Carryover** — roll a season forward from the line plan: styles are copied into the target season as Concepts with BOM and variants, ready for redevelopment.
- **Change Requests (ECR)** — formal engineering change requests at `/change-requests` with a review workflow; style status and target-price changes apply automatically on approval, other changes are tracked and marked applied by the team.
- **Installable PWA** — web app manifest + service worker with an offline fallback page; install StyleCore to your home screen.
- **Responsive navigation** — below the lg breakpoint the sidebar becomes a slide-in drawer (hamburger topbar, overlay, closes on navigation) so content uses the full phone screen; the current menu is always highlighted with an accent indicator, including nested pages.
- **Bilingual UI (EN / ID)** — the full app chrome (sidebar, actions), landing and pricing pages, sign-in/registration, dashboard, module page titles and every status/type label are available in English and Bahasa Indonesia; switch instantly from the sidebar or the public header (cookie-persisted). Deep form-field labels remain English.
- **Trade Documents** — every purchase order generates printable **Commercial Invoice**, **Packing List** and **Certificate of Origin (draft)** documents with seller/buyer letterheads, per-size lines (qty × unit price), auto-generated document numbers, and the PO's incoterm + payment terms (editable per PO).
- **Generic ERP Connector** — `/settings/integrations`: point StyleCore at any HTTP endpoint, test the connection, and push styles and purchase orders as HMAC-signed JSON with the configured API key; every attempt is recorded in a sync log. A generic connector — not a vendor-certified SAP/Oracle/Dynamics integration.

## What's included — and honest limits

StyleCore covers the core PLM workflow end to end: product data, BOM, tech packs, samples, costing, sourcing, quality, orders, trade documents and supplier collaboration, with multi-tenancy, permissions, API/webhooks and a generic ERP connector. It deliberately does **not** attempt 3D design engines, generative-AI design tools, competitor market-intelligence scraping, certified vendor ERP connectors (SAP/Oracle/Dynamics), a licensed regulatory database, or native mobile apps (the PWA covers mobile access). See [docs/CENTRIC-GAP-ANALYSIS.md](docs/CENTRIC-GAP-ANALYSIS.md) for the feature-by-feature comparison against Centric PLM, including the exact scope of partially covered areas.

## Landing page & pricing

| Plan | Price / month | Users | Styles |
|---|---|---|---|
| Starter | Rp 499.000 (≈ US$29) | 3 | 25 |
| Growth | Rp 1.499.000 (≈ US$89) | 15 | 200 |
| Enterprise | Rp 4.999.000 (≈ US$299) | Unlimited | Unlimited |

New workspaces start on **Starter**; the seeded demo organization runs on **Enterprise**. Full feature comparison lives on the in-app `/pricing` page and in the [product one-pager](docs/PRODUCT-ONE-PAGER.md).

## REST API v1

StyleCore exposes a JSON REST API under `/api/v1/` for integrations. Every request must carry an API key in the `x-api-key` header: either the deployment-wide key from the `API_KEY` environment variable (`.env.example` ships the documented demo key `sc-dev-key-12345`) or a per-organization key created by an admin at `/settings/api` (org keys are stored hashed, shown once, and can be revoked). Requests without a valid key receive `401` JSON. List endpoints support `?limit=` and `?offset=` pagination and return `{ data, total, limit, offset }`. The full spec is served at `/api/openapi.json` with a browsable reference at `/api-docs`. Organizations can also register **webhooks** (at `/settings/api`) to receive HMAC-signed event deliveries.

```bash
# List styles (paginated)
curl -H "x-api-key: sc-dev-key-12345" "http://localhost:3000/api/v1/styles?limit=5&offset=0"

# Get one style (includes BOM lines and SKUs)
curl -H "x-api-key: sc-dev-key-12345" http://localhost:3000/api/v1/styles/1

# Materials, suppliers, purchase orders
curl -H "x-api-key: sc-dev-key-12345" http://localhost:3000/api/v1/materials
curl -H "x-api-key: sc-dev-key-12345" http://localhost:3000/api/v1/suppliers
curl -H "x-api-key: sc-dev-key-12345" http://localhost:3000/api/v1/purchase-orders

# Create a style (201 Created)
curl -X POST -H "x-api-key: sc-dev-key-12345" -H "Content-Type: application/json" \
  -d '{"styleNumber":"AN-2701","name":"Satin Wrap Dress","brand":"ATELIER NOIR","season":"SS27","category":"Dresses","targetPrice":159}' \
  http://localhost:3000/api/v1/styles
```

## Tech stack

| Layer | Technology |
|---|---|
| Framework | [Next.js 16](https://nextjs.org) (App Router, Server Actions) |
| Language | TypeScript |
| UI | React 19, Tailwind CSS 4 |
| Database | PostgreSQL 16 via [Prisma ORM](https://www.prisma.io) 6 |
| Auth | Signed session cookie (HMAC), passwords hashed with bcryptjs |

## Getting started

### Prerequisites

- Node.js 20+ and npm
- PostgreSQL 16 — locally via Docker (`docker compose up -d db`), any managed Postgres, or see Deployment below for the full Docker stack

### Setup

```bash
# 1. Install dependencies
npm install

# 2. Create your environment file (set DATABASE_URL to your PostgreSQL instance)
cp .env.example .env

# 3. Start a local database if you don't have one (Docker)
docker compose up -d db

# 4. Create the database schema and load the initial data
npx prisma migrate dev
npm run db:seed

# 5. Start the development server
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

The seed also creates a second organization, **Bali Apparel Studio**, with its own admin (`admin@baliapparel.co` / `BaliAdmin123`) and one style of its own — sign in with it to see tenant isolation in action: each organization only ever sees its own data.

### Sample data

The seed loads realistic sample data for evaluation: 9 styles across 3 brands (ATELIER NOIR, STUDIO BASICS, NORDLYS), 14 materials, 4 suppliers (Indonesia, Bangladesh, China, Turkey), 38 BOM lines, 100 color/size variants with SKUs, 10 samples, 40 critical-path milestones, 3 costing scenarios, 2 RFQs with supplier quotes, 4 approval requests, 8 quality/compliance items, 4 purchase orders with WIP updates, and 6 season line plans — in mixed statuses, including overdue items so the dashboard and alerts are meaningful on first run. The seed also loads V3 data: sustainability scores/certifications/carbon factors on all materials, FX rates (EUR, GBP, CNY, IDR), one workflow template per entity type, packaging items with proof versions on two styles, 4 material purchase orders, starter inbox notifications, and a visual range board with all 9 styles placed. The supplier demo account is linked to PT Garment Indo Prima, so the vendor portal is populated on first login. The sample data can be removed and replaced with your team's real product data.

### Production build

```bash
npm run build
npm start
```

## Deployment (Docker)

The repository ships a multi-stage `Dockerfile` (Next.js standalone output) and a `docker-compose.yml` with the app and PostgreSQL 16:

```bash
# Full stack on http://localhost:3000
docker compose up -d --build

# First boot only: apply migrations and seed the demo dataset
docker compose exec app npx prisma migrate deploy
docker compose exec app npx prisma db seed
```

Environment variables (see `.env.example`):

| Variable | Purpose |
|---|---|
| `DATABASE_URL` | PostgreSQL connection string |
| `SESSION_SECRET` | Signs the session cookie — use a long random value in production |
| `API_KEY` | REST API v1 key (`x-api-key` header) |
| `API_ORG_SLUG` | Slug of the organization served by REST API v1 (defaults to the first organization) |
| `BLOB_READ_WRITE_TOKEN` | Optional — enables Vercel Blob upload storage (auto-set on Vercel when a Blob store is connected; leave unset for disk storage) |
| `POSTGRES_PASSWORD` | Database password used by `docker-compose.yml` |

Uploaded files live in the `uploads` Docker volume; database files in `pgdata`.

**Uploads on Vercel:** serverless filesystems are read-only/ephemeral, so uploads there are stored in [Vercel Blob](https://vercel.com/docs/storage/vercel-blob) instead of disk. Connect a Blob store to the Vercel project (Storage → Create → Blob, private access) — Vercel sets `BLOB_READ_WRITE_TOKEN` automatically and uploads switch to Blob with no code change. The store stays private: files are served back through the app's own `/uploads` route behind session authentication, exactly like disk-backed uploads. On Docker/VPS (and local dev) the token stays unset and uploads use the `uploads` volume / local disk as above.

## Security

- **Passwords** — hashed with bcrypt; a policy (minimum 10 characters, mixed case + digit) is enforced on registration, admin user creation, password resets and password changes. Users can change their own password at `/settings/password`.
- **Brute-force protection** — after 5 consecutive failed sign-ins an account is temporarily locked for 15 minutes (database-backed counter, reset on successful sign-in).
- **Sessions** — signed (HMAC) cookie, `HttpOnly`, `SameSite=Lax`, `Secure` in production, 7-day expiry. Deactivating a user revokes access immediately.
- **HTTP headers** — `X-Frame-Options`, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy` and a baseline Content-Security-Policy are set for all routes in `next.config.ts`.
- **Tenant isolation & authorization** — every root query is scoped to the signed-in user's organization, and module permissions are checked server-side in both pages and actions; the Supplier role is additionally confined to the vendor portal.
- **Audit trail** — significant actions are logged with actor, organization and timestamp and can be reviewed at `/settings/audit`.

## Testing

```bash
# Unit tests (Vitest): costing incl. waste, landed/retail math, SKU generation,
# currency conversion, sustainability rollup, password policy, PO breakdowns
npm test

# End-to-end smoke tests (Playwright, headless Chromium) against a running
# production build: login, style creation, BOM rollup, approval decision
npm run build && npm run start   # in one terminal
npm run test:e2e                 # in another (BASE_URL defaults to localhost:3000)

# Extended V4 verification suite: tenant isolation, permissions, lockout,
# password policy, audit, backup/restore round-trip, supplier portal, API
node tests/smoke-v4.mjs
```

CI (`.github/workflows/ci.yml`) runs on every push/PR: install, Prisma generate, unit tests, migrate + seed against a PostgreSQL service, production build, and lint.

## Backup & restore

- **In-app (per organization)** — `/settings/backup` exports all of the organization's product data as one JSON file and can restore such a file. Restore runs in a single transaction (a failed restore rolls back completely) and remaps all foreign keys, including supplier-portal user links. User accounts and passwords are managed separately and are not part of organization backups.
- **Full instance** — back up everything, including user accounts, with PostgreSQL tools:

```bash
pg_dump "$DATABASE_URL" > stylecore-full-backup.sql
psql "$DATABASE_URL" < stylecore-full-backup.sql   # restore
# or, with Docker:  docker compose exec db pg_dump -U stylecore stylecore > backup.sql
```

## Upgrading from V3 (SQLite)

V4 moves to PostgreSQL as the only supported database (SQLite support is dropped) and adds multi-tenancy. There is no automatic SQLite→PostgreSQL data migration: deploy V4 against a fresh PostgreSQL database (`prisma migrate deploy`), re-seed or re-import your data via the in-app backup/restore (a V4 instance can restore a JSON backup exported from another V4 instance), and set `DATABASE_URL` to a `postgresql://` connection string.

## Project structure

```
app/
  page.tsx          Root: public landing page for visitors, dashboard for signed-in users
  pricing/          Public pricing page (plans match the enforced limits)
  (app)/            Authenticated area (sidebar layout)
    onboarding/     Guided setup wizard (real completion detection)
    guide/          In-app user guide (links the full docs/USER-GUIDE.md)
    styles/         Style list (bulk actions, duplicate, archive), create/edit, detail (BOM v2, variants/SKUs, costing scenarios, RFQs, approvals, versions, samples, milestones, comments, photos/attachments, packaging & artwork, sustainability)
    inbox/          My Tasks inbox & notifications
    boards/         Visual range boards (drag-and-drop lifecycle columns)
    material-orders/  Material purchase orders with receiving
    dpp/            Digital Product Passport per style (QR code)
    reports/        Report builder + CSV download
    settings/       FX rates, workflow templates, display currency, user administration, permission matrix, audit log, backup & restore, change password, organization branding, plan & billing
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
  api/v1/           REST API v1 (x-api-key auth): styles, materials, suppliers, purchase-orders
  api/uploads/      Attachment upload/delete + file serving under /uploads/
  api/duplicate/    Style deep-copy endpoint used by the styles list
  api/reports/      Report-builder CSV export
  login/            Sign-in page
  register/         Organization self-service registration
components/         Sidebar (role-aware, tenant branding), dashboard, landing page, onboarding card, shared UI primitives, forms
lib/                Prisma client, auth/session, constants, costing helpers, CSV + PO utilities, notifications, currency/FX, sustainability, report definitions, API-key auth, duplicate-style, dashboard preferences, subscription plans & limit guards, onboarding state
docs/
  USER-GUIDE.md     Complete user guide (modules, roles, API, backup, deployment)
  PRODUCT-ONE-PAGER.md  Sales one-pager (problem, solution, pricing, positioning)
proxy.ts            Route guard: Supplier role is confined to the vendor portal
prisma/
  schema.prisma     Data model (Organization with plan & branding, UpgradeRequest, User, Supplier, Material, Style, StyleColor, StyleSize, Variant, BomLine, TechPack, Measurement, Sample, Milestone, CostScenario, Rfq, RfqQuote, Approval, VersionHistory, QualityItem, PurchaseOrder, WipUpdate, LinePlan, Comment, Activity, Attachment, Notification, Board, BoardItem, MaterialOrder, PackagingItem, PackagingProof, CurrencyRate, UserPreference, WorkflowTemplate)
  seed.js           Initial accounts and sample dataset (two organizations)
tests/
  unit/             Vitest unit tests for costing/SKU/currency/sustainability/password/plan-limit logic
  e2e.mjs           Playwright end-to-end smoke tests (npm run test:e2e)
  smoke-v4.mjs      Extended V4 verification suite (tenancy, security, backup)
  smoke-v5.mjs      V5 verification suite (landing, pricing, onboarding, limits, billing, branding) + seed-limit-org.mjs helper
Dockerfile          Multi-stage production image (standalone output)
docker-compose.yml  App + PostgreSQL 16 stack
.github/workflows/  CI: unit tests, migrate+seed smoke, build, lint
```

## Screenshots

| Landing page (public) | Pricing (public) | Onboarding wizard |
|---|---|---|
| ![Landing page](docs/screenshots/landing.png) | ![Pricing](docs/screenshots/pricing.png) | ![Onboarding](docs/screenshots/onboarding.png) |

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

| Visual board | My Tasks inbox | Material orders |
|---|---|---|
| ![Visual board](docs/screenshots/boards.png) | ![Inbox](docs/screenshots/inbox.png) | ![Material orders](docs/screenshots/material-orders.png) |

| Digital Product Passport | Report builder |
|---|---|
| ![Digital Product Passport](docs/screenshots/dpp.png) | ![Report builder](docs/screenshots/reports.png) |

| User administration (Settings) |
|---|
| ![Settings](docs/screenshots/settings.png) |

| Commercial invoice (V7) | ERP integrations (V7) | Dashboard in Bahasa Indonesia (V7) |
|---|---|---|
| ![Commercial invoice](docs/screenshots/invoice.png) | ![ERP integrations](docs/screenshots/integrations.png) | ![Dashboard in Indonesian](docs/screenshots/dashboard-id.png) |

| Global search | Change requests |
|---|---|
| ![Global search](docs/screenshots/search.png) | ![Change requests](docs/screenshots/change-requests.png) |

| Mobile — navigation drawer | Mobile — content full width | Active menu indicator |
|---|---|---|
| ![Mobile drawer](docs/screenshots/mobile-drawer.png) | ![Mobile dashboard](docs/screenshots/mobile-sidebar.png) | ![Active menu](docs/screenshots/sidebar-active.png) |

## Documentation

- [User Guide](docs/USER-GUIDE.md) — getting started, every module, roles & permissions, REST API, backup and deployment.
- [Product One-Pager](docs/PRODUCT-ONE-PAGER.md) — the sales summary: problem, solution, features, pricing and target customers.
- [Centric Gap Analysis](docs/CENTRIC-GAP-ANALYSIS.md) — feature-by-feature comparison against Centric PLM with honest scope notes.

## Roadmap

- Barcode / QR labels per SKU for sample-room scanning
- SSO / SAML and SCIM provisioning for enterprise identity providers
- Custom domains per organization
- Online payment integration for plan upgrades (currently manual review)

## License

MIT
