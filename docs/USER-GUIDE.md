# StyleCore PLM — User Guide

**StyleCore PLM** is a multi-tenant, enterprise-grade Product Lifecycle Management (PLM) web application for fashion and garment product development teams. This guide covers installation, first use, every module, roles and permissions, billing, the REST API, deployment, and troubleshooting.

---

## Table of Contents

1. [Introduction](#1-introduction)
2. [Getting Started](#2-getting-started)
3. [Onboarding Wizard](#3-onboarding-wizard)
4. [Dashboard](#4-dashboard)
5. [Styles and Product Master](#5-styles-and-product-master)
6. [Bill of Materials (BOM)](#6-bill-of-materials-bom)
7. [Variants and SKU Matrix](#7-variants-and-sku-matrix)
8. [Tech Packs](#8-tech-packs)
9. [Material and Color Library](#9-material-and-color-library)
10. [Samples](#10-samples)
11. [Costing Scenarios](#11-costing-scenarios)
12. [RFQs and Supplier Quotes](#12-rfqs-and-supplier-quotes)
13. [Approvals and Workflow Templates](#13-approvals-and-workflow-templates)
14. [Quality and Compliance](#14-quality-and-compliance)
15. [Purchase Orders and WIP Tracking](#15-purchase-orders-and-wip-tracking)
16. [Material Orders](#16-material-orders)
17. [Line Planning](#17-line-planning)
18. [Visual Boards](#18-visual-boards)
19. [Suppliers Directory](#19-suppliers-directory)
20. [Critical Path and Calendar](#20-critical-path-and-calendar)
21. [Comments, Activity Log, and Audit](#21-comments-activity-log-and-audit)
22. [Files and Photo Uploads](#22-files-and-photo-uploads)
23. [Inbox and Notifications](#23-inbox-and-notifications)
24. [Bulk Actions and Style Duplication](#24-bulk-actions-and-style-duplication)
25. [Packaging and Artwork](#25-packaging-and-artwork)
26. [Sustainability and Digital Product Passport](#26-sustainability-and-digital-product-passport)
27. [Multi-Currency](#27-multi-currency)
28. [CSV Import and Export](#28-csv-import-and-export)
29. [Report Builder](#29-report-builder)
30. [Roles and Permissions](#30-roles-and-permissions)
31. [Vendor Portal](#31-vendor-portal)
32. [Plans and Billing](#32-plans-and-billing)
33. [Organization Branding and Settings](#33-organization-branding-and-settings)
34. [REST API v1](#34-rest-api-v1)
35. [Backup and Restore](#35-backup-and-restore)
36. [Deployment with Docker](#36-deployment-with-docker)
37. [Troubleshooting and FAQ](#37-troubleshooting-and-faq)

---

## 1. Introduction

### What StyleCore PLM does

StyleCore PLM manages the complete journey of a garment style — from the first concept sketch through development, sampling, costing, approval, and bulk production, to a completed product. Instead of scattered spreadsheets, email threads, and chat messages, your team works in one shared workspace where:

- Every style has one authoritative record: product master data, BOM, tech pack, samples, costs, approvals, quality checks, and orders.
- Costs roll up automatically from the BOM, including waste, so margins are visible early — not after production.
- Suppliers participate through a secure vendor portal and see only their own work.
- Every change is logged, so you always know who changed what, and when.

### Who it is for

- Fashion brands developing seasonal collections.
- Garment manufacturers managing styles for multiple customers.
- Private-label and sourcing teams coordinating samples, quotes, and orders across factories.

### Key concepts

| Concept | Meaning |
|---|---|
| **Organization (tenant)** | Your company workspace. All data is isolated per organization and enforced server-side. No organization can see another organization's data. |
| **Style** | A single product under development, identified by a style number. The central record everything else attaches to. |
| **Lifecycle stage** | Where a style sits in development: Concept → Development → Sample → Costing → Production → Completed. |
| **BOM** | Bill of Materials — the list of fabrics, trims, labels, and packaging a style consumes, with quantities, prices, and waste %. |
| **Tech pack** | The printable specification sheet sent to a factory: construction, care, graded measurements, and BOM summary. |
| **Colorway / Size run** | The colors and sizes a style is offered in. Together they generate the SKU matrix. |
| **Sample** | A physical prototype round: Proto, Fit, PP (pre-production), or SMS (salesman sample). |
| **RFQ** | Request for Quotation — ask suppliers to quote on a style, compare quotes, and award one. |
| **WIP** | Work-in-progress updates from a factory on a purchase order. |
| **DPP** | Digital Product Passport — a public-facing page per style with composition, footprint, care, and supply-chain data, reachable by QR code. |

### Technology at a glance

Next.js 16 and TypeScript on the front and back end, Prisma ORM with PostgreSQL, Docker deployment, unit and end-to-end tests, and CI. See [Deployment with Docker](#36-deployment-with-docker).

---

## 2. Getting Started

### 2.1 Prerequisites

- Node.js 20 or later, and npm
- Docker (recommended, for PostgreSQL and for full-stack deployment)
- Or: any PostgreSQL 16 instance you can connect to

### 2.2 Install and run locally

```bash
# 1. Install dependencies
npm install

# 2. Create your environment file
cp .env.example .env

# 3. Start the database (Docker)
docker compose up -d db

# 4. Create the schema and load demo data
npx prisma migrate dev
npm run db:seed

# 5. Start the development server
npm run dev
```

Then open **http://localhost:3000**.

> Shortcut: `npm run db:setup` runs the migration and the seed in one step.

For a full-stack Docker run (application + database together), see [Deployment with Docker](#36-deployment-with-docker).

### 2.3 First login — demo accounts

The seed creates a demo organization with realistic sample data and four accounts, one per role:

| Role | Email | Password |
|---|---|---|
| Admin | `admin@stylecore.demo` | `admin123` |
| Merchandiser | `merch@stylecore.demo` | `merch123` |
| Designer | `design@stylecore.demo` | `design123` |
| Supplier | `supplier@stylecore.demo` | `supplier123` |

**Tips**

- Start as Admin to see every module, then sign in as Supplier to experience the vendor portal exactly as a factory would.
- The seeded data includes styles in mixed statuses — including overdue items — so the dashboard, inbox, and alerts are meaningful on first run.
- Change or remove demo accounts before using StyleCore with real data. Admins manage accounts in **Settings → Users**.

### 2.4 Registering your own organization

You do not need the demo data to start. StyleCore supports self-service registration:

1. Go to **/register**.
2. Create your organization and its first Admin account.
3. Sign in — you land in your own isolated workspace, with no access to any other organization's data, and no other organization can access yours.

Password rules apply at registration: minimum 10 characters, with mixed case and at least one digit. After 5 consecutive failed sign-ins, an account is temporarily locked for 15 minutes.

### 2.5 Navigation

After sign-in, the sidebar is role-aware: you only see modules your role is allowed to access. The sidebar also shows an unread badge for your inbox. Your display-currency preference and dashboard layout are remembered per user.

---

## 3. Onboarding Wizard

New organizations are guided through a short onboarding wizard / checklist after registration. It walks the first Admin through the essential setup steps in order, so a new workspace becomes productive in one sitting:

1. **Confirm organization details** — name and basic workspace information.
2. **Brand your workspace** — logo, brand color, and timezone (see [Organization Branding and Settings](#33-organization-branding-and-settings)).
3. **Invite your team** — create users and assign roles (Admin, Merchandiser, Designer, Supplier).
4. **Review your plan** — confirm your subscription plan and its limits (see [Plans and Billing](#32-plans-and-billing)).
5. **Create your first style** — add a product, its first BOM line, and a milestone, so the dashboard comes alive.

**Tips**

- You can leave and return; progress is tracked against the checklist.
- Invite suppliers last, once at least one style, sample, or RFQ exists for them to work on.

---

## 4. Dashboard

The dashboard is the home screen and your daily control panel.

**What it shows**

- **KPIs:** active styles, samples pending, overdue milestones, and total unit-cost rollup.
- **Styles by lifecycle stage:** how your range is distributed from Concept to Completed.
- **Highest-cost styles:** where margin pressure is concentrated.
- **Overdue and upcoming milestones:** what needs attention now, and what is due next.
- **Recent activity:** the latest changes across your organization.

**Key actions**

- Click any KPI or list item to jump to the underlying records.
- **Configure widgets:** show or hide dashboard blocks to match how you work. Preferences are saved per user.

**Tips**

- Check the dashboard first each morning: overdue milestones and pending samples surface here before they become production problems.
- Overdue milestones are also detected automatically when the dashboard or inbox loads, and generate notifications.

---

## 5. Styles and Product Master

The Styles module is the product master — the single source of truth for every product.

**What it does**

Each style record holds: style number, name, brand, season, category, lifecycle status, target and actual dates, and target price. From the style detail page you reach everything attached to that style: BOM, variants and SKUs, tech pack, costing scenarios, RFQs, approvals, samples, milestones, quality items, packaging, sustainability, comments, photos, and version history.

**Key actions**

- **Create a style:** Styles → New. Give it a unique style number, brand, season, and category.
- **Move a style through its lifecycle:** Concept → Development → Sample → Costing → Production → Completed. Status changes are written to the activity log automatically.
- **Search and filter:** by keyword, lifecycle status, and season.
- **Duplicate a style:** deep-copy a proven style as the starting point for a new one (see [Bulk Actions and Style Duplication](#24-bulk-actions-and-style-duplication)).
- **Archive:** archive finished or cancelled styles instead of deleting them, so history stays intact.

**Tips**

- Keep style numbers consistent with your internal numbering — SKUs are generated from them.
- Set a target price on every style early. Costing and margin views compare against it everywhere.

---

## 6. Bill of Materials (BOM)

**What it does**

The BOM lists everything a style consumes: fabrics, trims, labels, and packaging. Each line links to the material library and records placement, quantity, a price snapshot, color/size scope, and a **waste %**.

**Automatic cost rollup**

Line costs include the waste factor. The style's unit cost rolls up automatically:

> **Unit cost = materials (waste-adjusted) + labor + overhead**

The rollup is shown against the target price, so margin is visible on the style page at all times — no spreadsheet required.

**Key actions**

- **Add a line:** pick a material from the library, set placement, quantity, scope, and waste %.
- **Filter by colorway:** view the BOM as it applies to one colorway.
- **Versioning:** every BOM change bumps the BOM version and stores a snapshot, so you can see what changed between sample rounds.
- **Export:** download the per-style BOM as CSV.

**Tips**

- Set realistic waste % per material type (cutting waste differs sharply between fabrics and trims). Small waste errors compound across a full order.
- Materials already used on a BOM are protected from deletion in the library, so historical costs cannot break.

---

## 7. Variants and SKU Matrix

**What it does**

Define a style's colorways (with swatch hex values) and its size run, and StyleCore generates the full **color × size variant matrix** with auto-generated SKUs — for example, `AN-2602-NVY-M` for style AN-2602, navy, size M. A typical style can generate 100 or more SKUs without manual data entry.

**Key actions**

- **Add colorways:** name + swatch color per colorway.
- **Add sizes:** define the size run once per style.
- **Activate / deactivate SKUs:** drop a color-size combination you will not produce without deleting the matrix.
- Review the generated matrix before sharing style data with factories or sales channels.

**Tips**

- Finalize colorways before opening RFQs or purchase orders, so quotes and quantities map cleanly to SKUs.
- Deactivate rather than delete: deactivated SKUs keep historical orders and samples interpretable.

---

## 8. Tech Packs

**What it does**

The tech pack is the factory-facing specification for a style: construction details, care instructions, a graded measurement table (for example sizes S/M/L with tolerances), and a BOM summary — in one printable sheet.

**Key actions**

- **Edit:** update construction, care, and measurements in the built-in editor.
- **Print / Save as PDF:** use the print view to produce a clean document for a factory.
- **Versioning:** every save increments the tech pack version and stores a JSON snapshot in the version history. You can always show a factory exactly which version they received.

**Tips**

- Bump and re-send the tech pack after every approved fit change — and reference the version number in your sample comments.
- Keep tolerances explicit on every graded measurement; ambiguous measurements are the most common cause of sample rework.

---

## 9. Material and Color Library

**What it does**

A shared library of fabrics, trims, labels, and packaging, with composition, color, unit pricing, and supplier links. BOM lines draw from this library, so a price update in one place is reflected consistently.

**Key actions**

- **Create / edit materials:** name, type, composition, color, unit price, supplier, plus sustainability data (eco score, certifications, carbon factor — see Section 26).
- **CSV import:** bulk-load materials with a row-by-row validation report, so bad rows are identified before they enter the library.
- **CSV export:** download the full library.
- **Delete safely:** materials in use by a BOM cannot be deleted.

**Tips**

- Import your existing fabric list by CSV on day one instead of re-typing it.
- Keep one canonical entry per material; duplicates in the library become duplicates in every BOM.

---

## 10. Samples

**What it does**

The Sample Room manages physical sample rounds per style: **Proto, Fit, PP (pre-production), and SMS (salesman sample)**.

**Status workflow**

> Requested → In Production → Shipped → Received → Approved / Rejected

**Key actions**

- **Request a sample:** choose style, type, supplier, and due date.
- **Track status:** update as the factory produces and ships; overdue samples are highlighted automatically.
- **Record fitting comments:** keep fit feedback on the sample record, next to its photos.
- **Upload sample photos:** attach photos to the sample row (see Section 22).

**Tips**

- Log the fitting outcome the same day as the fitting. Rejected samples with clear comments get corrected faster.
- Watch the dashboard's "samples pending" KPI and the inbox for status-change notifications.

---

## 11. Costing Scenarios

**What it does**

Build multiple costing scenarios per style and compare them side by side before committing. Each scenario captures: supplier, a material snapshot from the BOM, labor, overhead, freight, duty %, and target margin — and calculates **landed cost** and **suggested retail price** automatically.

**Key actions**

- **Create scenarios:** one per supplier, factory, or material option.
- **Compare:** the side-by-side table highlights the lowest landed cost.
- **Check margin:** compare each scenario against the style's target price.

**Tips**

- Snapshot costs per round. When material prices move, create a new scenario instead of overwriting history.
- Include freight and duty in every scenario — comparing ex-factory prices alone produces false winners.

---

## 12. RFQs and Supplier Quotes

**What it does**

Run a structured Request for Quotation on any style: invite suppliers to quote, collect comparable quotes, and award the winner — with a full audit trail.

**Status flow**

> Open → Quotes Received → Awarded → Closed

**Key actions**

- **Open an RFQ** on a style.
- **Collect quotes:** each quote records unit price, MOQ, and lead time. Suppliers can submit quotes themselves through the vendor portal.
- **Compare and award:** review quotes side by side and award the winning quote. The RFQ and the style reflect the award.

**Tips**

- Compare on lead time and MOQ as well as unit price; the cheapest quote is not always the cheapest order.
- Close RFQs after award so suppliers stop quoting against a decided style.

---

## 13. Approvals and Workflow Templates

**What it does**

Formal approval requests for styles, tech packs, samples, and cost scenarios — with an approver role, a step checklist, and Approve / Reject decisions with comments, visible on the style page.

**Workflow templates**

Admins define ordered, multi-step approval templates per entity type in **Settings**. New approvals then follow the template step by step: only the current step can be decided, and approving advances to the next step.

**Key actions**

- **Request approval:** pick the item, the template / approver role, and submit.
- **Decide:** approve or reject with a comment. Decisions and comments are logged.
- **Track:** pending approvals for your role appear in your inbox.

**Tips**

- Keep templates short — two or three steps cover most garment decisions. Long chains stall sampling.
- Always comment on a rejection; the comment is what the requester acts on.

---

## 14. Quality and Compliance

**What it does**

Track every quality and compliance item per style and supplier in one register:

- Lab dips and strike-offs
- Test reports
- Inspections
- CAPA (corrective and preventive actions)

Each item has a status workflow, pass/fail result, due date, and overdue highlighting.

**Key actions**

- **Create an item:** type, style, supplier, due date.
- **Record results:** pass/fail plus notes and attachments.
- **Follow up CAPAs:** keep corrective actions open until verified closed.

**Tips**

- Create lab dip and strike-off items at the same time as the first sample request — color approval is on the critical path more often than teams expect.
- Filter by overdue weekly; a missed test report can block a shipment.

---

## 15. Purchase Orders and WIP Tracking

**What it does**

Bulk purchase orders per style and supplier, with per-size quantity breakdowns, ex-factory and ship dates, and factory work-in-progress (WIP) tracking with progress bars.

**Status flow**

> Issued → In Production → QC → Shipped → Delivered

**Key actions**

- **Create a PO:** style, supplier, per-size quantities, ex-factory and ship dates.
- **Post / review WIP:** factories post WIP updates (stage, % complete, notes) from the vendor portal; your team reviews progress without chasing by email.
- **Export:** download purchase orders as CSV.

**Tips**

- Check WIP % against the ex-factory date, not the calendar: 60% complete with 90% of the time gone is a late order.
- Keep per-size breakdowns accurate at PO creation — factories cut to the PO, not to later corrections.

---

## 16. Material Orders

**What it does**

Order fabrics and trims from suppliers separately from garment POs, with quantities, unit prices, expected dates, and receiving.

**Status flow**

> Draft → Ordered → Partially Received → Received

**Key actions**

- **Create an order:** material, supplier, quantity, expected date.
- **Receive:** record received quantity; status updates automatically, including partial receipts.

**Tips**

- Receive against the order in the system on the day goods arrive — partial-receipt accuracy is what makes material stock conversations honest.

---

## 17. Line Planning

**What it does**

Season × brand assortment planning: set targets for styles, units, and budget per season, and see actuals computed live from your styles and purchase orders, with progress bars and variance.

**Key actions**

- **Create a line plan:** season, brand, target styles, target units, budget.
- **Review variance:** compare target vs. actual as the season develops and rebalance early.

**Tips**

- Review the line plan at each lifecycle gate: a season that is over-assorted at Costing stage is still fixable; at Production stage it is not.

---

## 18. Visual Boards

**What it does**

Season and brand range boards that show styles as cards — photo, style number, unit cost, target price — arranged in columns by lifecycle stage.

**Key actions**

- **Drag and drop:** move a card between stage columns; the style's lifecycle status updates with it.
- **Build a board per season / brand** for range reviews and sign-off meetings.

**Tips**

- Use boards in range-review meetings instead of slide decks: the board is live data, so decisions made in the meeting are already recorded.

---

## 19. Suppliers Directory

**What it does**

A directory of your factories and material suppliers: country, contact details, 0–5 star rating, notes, and live counts of linked materials and samples.

**Key actions**

- **Add / edit suppliers** and link them to materials, samples, RFQs, and orders.
- **Link supplier user accounts** to their company (Admin, in Settings → Users) — this link is what scopes the vendor portal.

**Tips**

- Rate suppliers after each delivered order while the experience is fresh; ratings are most useful when they are current and comparative.

---

## 20. Critical Path and Calendar

**What it does**

Milestones per style, grouped into **Overdue / Upcoming / Completed**, with due-date highlighting and inline status updates. This is your season's critical path in one view.

**Key actions**

- **Add milestones** to a style with owners and due dates.
- **Update status inline** as work completes.
- **Work the overdue group first** — it is sorted for action, not decoration.

**Tips**

- Every style should carry at least: tech pack issue, Proto, Fit approval, PP approval, ex-factory. Missing milestones are invisible delays.

---

## 21. Comments, Activity Log, and Audit

**What it does**

- **Comments:** discussion threads on every style, kept with the record instead of in email.
- **Activity log:** automatic entries for status changes, BOM edits, sample and milestone updates, and more — with user and timestamp.
- **Audit log (Admin):** sign-ins, user administration, data changes, approvals, and backup/restore events, reviewable and filterable in **Settings → Audit**.

**Tips**

- Comment on the style, not in a chat app. Six months later, the style page is where the team will look for the decision.

---

## 22. Files and Photo Uploads

**What it does**

Upload style photos, sample photos, and document attachments (images, PDF, CSV, and Office files; maximum 5 MB per file, type-validated server-side). Files appear as galleries on the style page and on sample rows, and can be deleted by users with edit access.

**Tips**

- Attach the approved fit photo to the approved sample — it becomes the fastest reference in any later quality dispute.
- Keep file names meaningful before upload; galleries are browsed visually, not searched.

---

## 23. Inbox and Notifications

**What it does**

A personal **My Tasks** inbox and notification center. Notifications are generated for:

- Approval requests awaiting your role
- Sample status changes
- New RFQ quotes
- Overdue milestones (detected automatically when the inbox or dashboard loads)

The sidebar shows an unread badge.

**Key actions**

- **Open the inbox** to work your queue.
- **Mark read / mark all read** to keep the badge meaningful.

**Tips**

- Treat a zero unread count as your end-of-day goal; everything that needs you arrives here.

---

## 24. Bulk Actions and Style Duplication

**What it does**

- **Bulk actions:** multi-select styles with checkboxes and apply lifecycle-status changes, archive / unarchive, or delete in one action.
- **Duplicate style:** deep-copy a style — including BOM, colors/sizes/SKUs, and tech pack — as the template for a new style.

**Tips**

- Duplicate last season's proven styles instead of starting from blank records; edit the differences.
- Archive in bulk at season end rather than deleting, to preserve costing history for next season's negotiations.

---

## 25. Packaging and Artwork

**What it does**

Per-style packaging items — main label, hangtag, polybag, carton, care label — each with artwork proof cycles.

**Proof flow**

> Draft → In Proof → Approved / Changes Requested

Each item keeps versioned proofs and a comment log per version.

**Tips**

- Start packaging proofs during sampling, not after PP approval: labels and hangtags have their own lead times and are a classic cause of late shipments.

---

## 26. Sustainability and Digital Product Passport

**What it does**

Materials carry an **eco score (0–100)**, certifications, and a carbon factor. Each style shows:

- A **BOM-weighted sustainability score**
- An **estimated CO2e per unit**

The **Digital Product Passport (DPP)** page per style — `/dpp/[styleId]` — presents composition, footprint, care information, and supply-chain countries, with a scannable **QR code** that can be printed on a label or hangtag.

**Tips**

- Complete eco data when you create a material, not retrospectively; style scores are only as complete as the underlying materials.
- Use the DPP QR code on salesman samples to show buyers the product story early.

---

## 27. Multi-Currency

**What it does**

USD is the base currency. Admins maintain FX rates (EUR, GBP, CNY, IDR) in **Settings**, and style costing and scenario totals can be displayed converted into a selectable currency. Each user's display-currency choice persists.

**Tips**

- Update FX rates on a fixed cadence (for example, weekly) and note the date — scenario comparisons are only fair when they share a rate set.

---

## 28. CSV Import and Export

**What it does**

- **Export (one click):** styles, materials, per-style BOM, and purchase orders as CSV.
- **Import:** materials by CSV, with a row-by-row validation report.

**Tips**

- Export before any large bulk edit — the CSV is a quick external snapshot of the data as it was.
- Fix import validation errors in the source file and re-import, rather than correcting rows one by one in the UI.

---

## 29. Report Builder

**What it does**

Build ad-hoc reports at **/reports**: choose the entity, the columns, and a status filter; view results on screen and download as CSV. Dashboard widgets are separately configurable per user (see Section 4).

**Tips**

- Save your report definitions as a team convention (entity + columns + filter) so recurring reports are reproducible by anyone.

---

## 30. Roles and Permissions

### The four roles

| Role | Typical user | Summary |
|---|---|---|
| **Admin** | Workspace owner / operations lead | Full access, including user administration, permission matrix, audit log, backup/restore, branding, and billing. |
| **Merchandiser** | Merchandiser / sourcing | Day-to-day product work: styles, BOM, costing, RFQs, samples, orders, line plan. |
| **Designer** | Designer / product developer | Creative and technical work: styles, tech packs, materials, samples, boards. |
| **Supplier** | Factory / vendor user | Vendor portal only — sees only their own company's samples, RFQs, and purchase orders. All internal modules are blocked server-side. |

Exact access per role is not hard-coded opinion — it is your organization's configurable matrix (below), and the table above is a summary of the default intent.

### The permission matrix

Admins edit a granular matrix in **Settings**:

- **Rows:** roles (Admin, Merchandiser, Designer, Supplier)
- **Columns:** modules (Styles, Materials, Samples, Suppliers, Orders, Quality, Boards, Reports, Settings, and related modules)
- **Levels per cell:**
  - **NONE** — no access; the module is hidden and blocked server-side
  - **VIEW** — read-only access
  - **EDIT** — create, update, and delete within the module

Permissions are enforced in both pages and server actions — hiding a menu is never the only protection.

### User administration (Admin)

In **Settings → Users**, Admins can:

- Create / invite users and assign roles
- Link a supplier user account to its supplier company (this link scopes the vendor portal)
- Deactivate / reactivate accounts — deactivation revokes access immediately
- Reset passwords

### Account security

- Password policy: minimum 10 characters, mixed case + digit, enforced on registration, admin user creation, password resets, and password changes. Users change their own password in **Settings → Password**.
- Lockout: 5 consecutive failed sign-ins locks the account for 15 minutes.
- Sessions: signed, HttpOnly cookies with a 7-day expiry.

**Tips**

- Give every person their own account. Shared logins destroy the value of the activity and audit logs.
- Review the permission matrix whenever someone changes role internally — access should follow the job, not history.

---

## 31. Vendor Portal

The vendor portal is the supplier's view of StyleCore — deliberately narrow, and enforced server-side.

**What a supplier sees**

- **Only their own company's data:** their samples, open RFQs for them, and their purchase orders.
- **Sample work:** view sample requests and update progress on their samples.
- **RFQ quotes:** view open RFQs and submit quotes (unit price, MOQ, lead time).
- **Purchase orders + WIP:** view their POs and post WIP updates (stage, % complete, notes).

**What a supplier never sees**

- Other suppliers, their quotes, or their orders
- Internal costing scenarios, margins, target prices beyond what an RFQ requires, line plans, reports, settings, or any other internal module

Isolation is enforced on the server for every query, and the Supplier role is confined to the portal by the route guard — it is not merely a hidden menu.

**Getting a supplier started**

1. Create the supplier company in the **Suppliers** directory.
2. Admin creates the supplier's user account in **Settings → Users** and links it to that company.
3. The supplier signs in with the demo-style flow (for evaluation: `supplier@stylecore.demo` / `supplier123`, linked to the seeded supplier company) and lands directly in the portal.

**Tips for internal teams**

- Post clear due dates and quantities: the portal is what the factory works from, so ambiguity there becomes delay.
- Check WIP posts and quote submissions in your inbox — both generate notifications.

---

## 32. Plans and Billing

StyleCore is sold as a subscription per organization. Plans limit **users** and **styles**; all core modules are included in every plan — there are no per-module fees.

### Plans

| Plan | Price / month | Approx. USD | Users | Styles | Support |
|---|---|---|---|---|---|
| **Starter** | Rp 499.000 | ~US$29 | 3 | 25 | Standard |
| **Growth** | Rp 1.499.000 | ~US$89 | 15 | 200 | Standard |
| **Enterprise** | Rp 4.999.000 | ~US$299 | Unlimited | Unlimited | Priority |

Prices in Indonesian Rupiah (IDR); USD figures are approximate conversions for reference.

### Limits and enforcement

- Plan limits are **enforced**: when your organization reaches its user or style limit, creating another user or style is blocked until you upgrade or free capacity (for example, by deactivating a user or archiving is not a substitute for deletion where a hard count applies — check your current usage first).
- View current plan and live usage counts in **Settings → Billing** (Plan & Usage).

### Upgrades — manual billing model

There is **no online payment yet**. Billing is manual:

1. In **Settings → Billing**, submit an **upgrade request** for the plan you want.
2. The StyleCore team reviews the request and contacts you to complete billing.
3. Once confirmed, your plan and limits are updated.

**Tips**

- Upgrade before a season starts, not mid-season: hitting the style limit during range creation is avoidable friction.
- Growth is the natural home for most SME teams; Enterprise fits multi-brand or high-volume operations that need unlimited scale and priority support.

---

## 33. Organization Branding and Settings

Admins configure the workspace in **Settings → Organization**:

- **Organization name**
- **Logo**
- **Brand color**
- **Timezone** — used for dates, due-date highlighting, and overdue detection across the workspace

Other settings areas:

| Area | What it controls |
|---|---|
| **Settings → Users** | User accounts, roles, supplier links, activation, password resets |
| **Settings → Permissions** | The role × module permission matrix |
| **Settings → Billing** | Current plan, usage vs. limits, upgrade requests |
| **Settings → Workflow Templates** | Ordered multi-step approval templates per entity type |
| **Settings → FX Rates / Currency** | FX rates against the USD base; display currency |
| **Settings → Audit** | Filterable audit log (Admin) |
| **Settings → Backup** | JSON export / restore of organization data |
| **Settings → Password** | Change your own password |

**Tips**

- Set the timezone correctly at setup: overdue logic depends on it.
- Upload the logo and brand color during onboarding — a branded workspace builds team and supplier confidence from the first login.

---

## 34. REST API v1

StyleCore exposes a JSON REST API for integrations, under `/api/v1/`.

### Authentication

Every request must carry your API key in the `x-api-key` header. The key is configured with the `API_KEY` environment variable (`.env.example` ships the documented demo key `sc-dev-key-12345` — change it in production). Requests without a valid key receive `401` JSON.

The API serves the organization configured by `API_ORG_SLUG` (defaults to the first organization). Responses are organization-scoped.

### Endpoints

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/v1/styles` | List styles (paginated) |
| GET | `/api/v1/styles/:id` | Get one style, including BOM lines and SKUs |
| POST | `/api/v1/styles` | Create a style (`201 Created`) |
| GET | `/api/v1/materials` | List materials |
| GET | `/api/v1/suppliers` | List suppliers |
| GET | `/api/v1/purchase-orders` | List purchase orders |

List endpoints support `?limit=` and `?offset=` pagination and return:

```json
{ "data": [], "total": 0, "limit": 20, "offset": 0 }
```

### Examples (curl)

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

**Tips**

- Keep the API key secret and rotate it by changing `API_KEY` and restarting the app.
- Use pagination on list calls in integrations; do not assume a full dataset fits in one response.

---

## 35. Backup and Restore

### In-app backup (per organization)

Admins use **Settings → Backup**:

- **Export:** download the full organization dataset as one JSON file.
- **Restore:** import such a file. Restore runs in a single transaction — a failed restore rolls back completely — and remaps all foreign keys, including supplier-portal user links.

User accounts and passwords are managed separately and are **not** part of organization backups.

### Full-instance backup (operators)

To back up everything, including user accounts, use PostgreSQL tools:

```bash
pg_dump "$DATABASE_URL" > stylecore-full-backup.sql
psql "$DATABASE_URL" < stylecore-full-backup.sql   # restore

# Or, with Docker:
docker compose exec db pg_dump -U stylecore stylecore > backup.sql
```

**Tips**

- Export an in-app backup before major data work (bulk imports, season rollover, plan changes).
- Test a restore on a non-production instance at least once, so the procedure is proven before you need it urgently.

---

## 36. Deployment with Docker

The repository ships a multi-stage `Dockerfile` (Next.js standalone output) and a `docker-compose.yml` with the application and PostgreSQL 16.

### Full-stack deployment

```bash
# Full stack on http://localhost:3000
docker compose up -d --build

# First boot only: apply migrations and seed the demo dataset
docker compose exec app npx prisma migrate deploy
docker compose exec app npx prisma db seed
```

For production use without demo data, run migrations and create your organization via `/register` instead of seeding.

### Production build without Docker

```bash
npm run build
npm start
```

### Environment variables

| Variable | Purpose |
|---|---|
| `DATABASE_URL` | PostgreSQL connection string |
| `SESSION_SECRET` | Signs the session cookie — use a long random value in production |
| `API_KEY` | REST API v1 key (`x-api-key` header) |
| `API_ORG_SLUG` | Slug of the organization served by REST API v1 (defaults to the first organization) |
| `POSTGRES_PASSWORD` | Database password used by `docker-compose.yml` |

Uploaded files live in the `uploads` Docker volume; database files live in `pgdata`.

### Security checklist for production

- Set a long, random `SESSION_SECRET` and a non-demo `API_KEY`.
- Serve over HTTPS (sessions use the `Secure` cookie flag in production).
- Security headers are set for all routes (frame, content-type, referrer, permissions, and a baseline Content-Security-Policy).
- Back up PostgreSQL on a schedule (see Section 35).

### Tests and CI (for operators and contributors)

```bash
npm test            # Unit tests (Vitest): costing incl. waste, landed/retail math,
                    # SKU generation, currency, sustainability, password policy, PO breakdowns

npm run test:e2e    # End-to-end smoke tests (Playwright) against a running production build
node tests/smoke-v4.mjs   # Extended suite: tenant isolation, permissions, lockout,
                          # password policy, audit, backup/restore, supplier portal, API
```

CI runs on every push / pull request: install, Prisma generate, unit tests, migrate + seed against a PostgreSQL service, production build, and lint.

---

## 37. Troubleshooting and FAQ

### I cannot sign in. What should I check?

- Confirm the email and password — demo accounts are listed in Section 2.3.
- After 5 consecutive failed attempts an account locks for 15 minutes. Wait, then retry, or ask an Admin to reset the password in **Settings → Users**.
- If you were recently deactivated, only an Admin can reactivate your account.

### I do not see a module in the sidebar.

Your role's permission for that module is set to NONE. An Admin can change it in **Settings → Permissions**. Supplier accounts intentionally see only the vendor portal.

### A supplier says they cannot see a sample, RFQ, or order.

Check, in order: (1) the supplier user account is linked to the correct supplier company in **Settings → Users**; (2) the sample / RFQ / PO is assigned to that same supplier company; (3) the item is in a status visible to suppliers (for example, the RFQ is open).

### My style's unit cost looks wrong.

Check the BOM: line quantities, price snapshots, and especially **waste %** per line — line costs include waste. Then check labor and overhead on the style. Remember that material price snapshots are taken per BOM line; updating the library price does not silently rewrite existing BOM history.

### Margin looks wrong on a costing scenario.

Verify freight, duty %, labor, and overhead are all filled in, and that you are comparing against the style's target price in the same display currency and FX rate set.

### I hit my plan's user or style limit.

View usage in **Settings → Billing** and either free capacity or submit an upgrade request there. Upgrades are reviewed manually by the StyleCore team (see Section 32).

### An upload failed.

Files are limited to 5 MB and validated by type server-side (images, PDF, CSV, Office). Reduce the file size or convert the format and retry.

### The dashboard shows overdue items I thought were done.

Update the underlying milestone, sample, or quality item status — overdue detection is automatic and status-driven, so closing the source record clears the alert and its notification.

### How do I move data from the demo organization to my real one?

Register your own organization via `/register` for a clean workspace. For operator-managed moves between instances, use **Settings → Backup** JSON export/restore (same major version), or PostgreSQL tools for a full instance.

### Can I integrate StyleCore with other systems?

Yes — use the REST API v1 (Section 34) for styles, materials, suppliers, and purchase orders, and CSV import/export (Section 28) for bulk data exchange.

### Where do I get help?

- **Standard support:** included with Starter and Growth plans.
- **Priority support:** included with the Enterprise plan.
- Start from **Settings → Billing** for plan questions and upgrade requests, and include your organization name and a screenshot of the issue when reporting a problem.

---

*StyleCore PLM — User Guide. Covers product versions V1–V5: core PLM modules, multi-tenant platform and security, landing/pricing, onboarding, subscription plans and limits, tenant branding, and billing.*
