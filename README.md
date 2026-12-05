# StyleCore PLM

**StyleCore PLM** is a production-ready, full-stack **Product Lifecycle Management (PLM)** web application for fashion and garment product development teams. It covers the complete journey of a garment style from concept to production: product master data, bill of materials with automatic costing, tech packs, sample tracking, supplier management and critical-path milestones.

![StyleCore PLM dashboard](docs/screenshots/dashboard.png)

## Features

- **Role-based login** — session authentication with four roles (Admin, Merchandiser, Designer, Supplier) and seeded demo accounts.
- **Dashboard** — live KPIs (active styles, samples pending, overdue milestones, total unit-cost rollup), styles by lifecycle stage, highest-cost styles, overdue/upcoming milestones, recent activity.
- **Styles / Products** — full CRUD product master: style number, name, brand, season, category, lifecycle status (Concept → Development → Sample → Costing → Production → Completed), target/actual dates, target price. Search + filter by status and season.
- **Bill of Materials (BOM)** — multi-line BOM per style linked to the material library, with placement, quantity and price snapshot per line; automatic line costs, total material cost, and full unit-cost rollup (materials + labor + overhead) with margin vs. target price.
- **Material & Color Library** — CRUD for fabrics, trims, labels and packaging with composition, color, unit pricing and supplier links; materials in use by a BOM are protected from deletion.
- **Tech Packs** — per-style printable specification sheet (construction details, care instructions, graded measurement table for sizes S/M/L with tolerances, BOM summary) with a built-in editor and a Print / Save-as-PDF view.
- **Sample Room** — sample requests per style (Proto, Fit, PP, SMS) with a full status workflow (Requested → In Production → Shipped → Received → Approved / Rejected), suppliers, due dates with overdue highlighting, and fitting comments.
- **Suppliers** — CRUD supplier directory with country, contact details, 0–5 star rating, notes, and live counts of linked materials and samples.
- **Critical Path / Calendar** — milestones per style grouped into Overdue / Upcoming / Completed, with due-date highlighting and inline status updates.
- **Comments & Activity Log** — discussion threads on every style, plus an automatic audit trail: status changes, BOM edits, sample and milestone updates are logged with user and timestamp.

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

The seed loads realistic sample data for evaluation: 9 styles across 3 brands (ATELIER NOIR, STUDIO BASICS, NORDLYS), 14 materials, 4 suppliers (Indonesia, Bangladesh, China, Turkey), 38 BOM lines, 10 samples and 40 critical-path milestones in mixed statuses — including overdue items so the dashboard and alerts are meaningful on first run. The sample data can be removed and replaced with your team's real product data.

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
    styles/         Style list, create/edit, detail (BOM, samples, milestones, comments)
    styles/[id]/techpack/   Printable tech pack + editor
    materials/      Material & color library
    samples/        Sample room
    suppliers/      Supplier directory
    calendar/       Critical path / milestones
  actions/          Server Actions (auth, styles, materials, suppliers, samples, milestones)
  login/            Sign-in page
components/         Sidebar, shared UI primitives, forms
lib/                Prisma client, auth/session, constants, activity logging
prisma/
  schema.prisma     Data model (User, Style, BomLine, Material, Supplier, Sample, Milestone, TechPack, Measurement, Comment, Activity)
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

## Roadmap

- Image uploads for styles and sample photos
- Purchase orders and bulk-production tracking
- Email notifications for overdue milestones
- Multi-currency costing and size-ratio breakdowns
- PostgreSQL deployment option (swap the Prisma datasource)

## License

MIT
