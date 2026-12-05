# Centric PLM vs StyleCore PLM — Gap Analysis

_Last updated: 2026-12-06 (V7 final partials sweep). Sources: centricsoftware.com product pages and module listings, Microsoft Marketplace module list for Centric PLM, and 2026 review roundups (SelectHub, SoftwareWorld, Techjockey, Nerdisa). Status key: **Covered** = StyleCore has a working equivalent · **Partial** = present but shallower than Centric · **Missing (realistic)** = portable in this codebase, scheduled/done in V6 · **Out of scope** = deliberately not attempted, with reason._

| Centric PLM capability | StyleCore status | Notes |
|---|---|---|
| Product specifications / product data management | Covered | Styles master data, lifecycle statuses, bulk edit, duplicate |
| Material management library | Covered | Materials + color library, suppliers, sustainability data |
| Bill of Materials | Covered | Multi-line BOM, per-colorway scope, waste %, costing rollup |
| Tech packs | Covered | Print/PDF view + editor + measurements; **Excel (.xlsx) export added V6** |
| Sample management | Covered | Workflow, fitting comments; **measurement evaluation vs spec ± tolerance added V6** |
| Sample measurement / fit evaluation | Covered (V6) | Per-point actual vs spec, PASS/FAIL, overall result |
| Line planning / merchandise planning | Partial | Season/brand line plan with targets vs actuals; Centric Planning (financial planning, AI forecasting) is a separate suite product |
| **Season carryover / range rollover** | Covered (V6) | Copy a season's styles into a target season as Concepts |
| Calendar / critical path | Covered | Milestones, overdue alerts; **iCal feed export added V6** |
| Workflow & approvals | Covered | Templates with ordered role steps, approve/reject, versioning |
| Engineering change management | Covered (V6) | Formal change requests (ECR) with review workflow; style-status and target-price changes auto-apply on approval, all other changes are tracked and applied manually (stated in the UI) |
| Quality management (inspections, NCR, CAPA) | Covered | Lab dips, strike-offs, test reports, inspections, CAPA |
| Compliance management | Partial | Quality/compliance items + certifications tracked; no live regulatory database subscription |
| Packaging & artwork proofing | Covered | Packaging items with versioned proof cycles |
| Product sourcing / RFQ | Covered | RFQ, multi-supplier quotes, award flow |
| Supplier collaboration portal | Covered | Role-isolated vendor portal (samples, RFQs, POs, WIP) |
| **Supplier scorecards / intelligent sourcing analytics** | Covered (V6) | On-time samples, quality pass rate, PO delivery, rating → composite score |
| Costing & margin management | Covered | Scenarios, landed cost, multi-currency, RFQ comparison |
| Purchase orders & WIP tracking | Covered | Product POs + material POs, size breakdowns, WIP stages |
| Visual Boards / product presentation | Covered | Drag-and-drop collection boards |
| Sustainability (scores, carbon, DPP) | Covered | Material eco scores, per-style carbon estimate, Digital Product Passport with QR |
| Sustainability connectors (e.g. Higg) | Out of scope | Requires third-party platform subscriptions/API partnerships |
| Formulation management (cosmetics/F&B) | Out of scope | Different vertical; StyleCore targets fashion/garment |
| 3D connectors (CLO, Browzwear, Optitex) | Out of scope | Proprietary 3D engines/viewers cannot be replicated realistically |
| Adobe Illustrator plugin | Out of scope | Native plugin for a proprietary desktop app; out of web-app scope |
| ERP integrations (SAP, Oracle, Dynamics) | Partial | REST API v1 + CSV import/export + webhooks (V6) plus a **generic outbound ERP connector (V7)**: per-org endpoint + API key, connection test, signed JSON pushes of styles and POs with a sync log at `/settings/integrations`. Still no vendor-certified SAP/Oracle/Dynamics connectors |
| REST API | Covered | /api/v1 with API-key auth; **per-org API keys + OpenAPI docs added V6** |
| Webhooks | Covered (V6) | Signed (HMAC) deliveries with delivery log |
| Global search | Covered (V6) | Cross-entity search: styles, materials, suppliers, samples, POs |
| Collaboration: comments, @mentions, notifications | Covered | Comments, activity log, inbox; **@mentions added V6** |
| Email notifications | Covered (V6) | SMTP via env config; in-app notifications remain primary, email silently skipped when SMTP unconfigured |
| Real-time chat / video (Slack-style) | Out of scope | External comms tools integrate better than a built-in clone |
| Mobile apps (native iOS/Android) | Partial | **PWA added V6** (installable, offline shell); native apps out of scope |
| SSO | Partial | **Google sign-in (OIDC) added V6** when env-configured; SAML out of scope for target SME segment |
| 2FA | Covered (V6) | TOTP authenticator apps, self-service enrollment at /settings/security |
| Multi-tenancy / multi-site | Covered | Organization tenancy with server-side isolation, plans & limits |
| Roles & granular permissions | Covered | Per-module view/manage permission matrix |
| Audit trail | Covered | Activity log + audit entries for security-relevant events |
| Reporting & dashboards | Covered | Configurable dashboard widgets, report builder with CSV export |
| Advanced analytics / AI insights | Out of scope | Centric's AI Studio / forecasting is a separate AI platform |
| Market intelligence (competitor scraping) | Out of scope | Global scraping platform, separate Centric product |
| Pricing & inventory optimization suite | Out of scope | Separate Centric suite product (retail pricing/allocation), not core PLM |
| Trade management (tariffs/customs docs) | Covered (V7) | Duty % in landed costing plus generated trade documents per PO: **commercial invoice, packing list and certificate of origin (draft)** with letterhead, per-size qty × price lines, auto document numbers, incoterm + payment terms editable on the PO. A licensed HS-code/tariff database remains out of scope |
| Localization / multi-language UI | Covered (V7, scoped) | **Bilingual EN/ID UI**: app chrome (sidebar nav, actions), landing + pricing pages, login/register, dashboard headings, module page titles/subtitles and ALL status/type enum labels are translated via `lib/i18n.ts` with a cookie-persisted switcher. Deep form-field labels inside module forms remain English — that is the exact remaining scope. Multi-currency covered separately |
| Cloud / on-prem deployment | Covered | Docker Compose (app + PostgreSQL), self-hostable |

## V6 porting summary

Ported in V6: sample measurement evaluation, SMTP email notifications, TOTP 2FA, Google sign-in (OIDC, env-gated), per-org API keys, webhooks with signed deliveries, global search, @mentions, iCal export, styles CSV import, tech pack Excel export, supplier scorecards, season carryover, change requests (ECR), PWA basics, OpenAPI docs.

Deliberately out of scope: 3D engines/viewers, generative-AI design, global market-intelligence scraping, native mobile apps (PWA covers the need), SAML (Google OIDC covers SSO for the target segment), multi-instance clustering, third-party sustainability data connectors, formulation management for non-fashion verticals.

## V7 porting summary

Ported in V7 (the final realistic partials): bilingual EN/ID UI localization (scoped as stated in the Localization row), trade documents (commercial invoice, packing list, certificate of origin draft) generated from purchase orders with incoterm/payment terms, and a generic outbound ERP connector (endpoint config, connection test, signed pushes of styles/POs, sync log). The Partial rows that remain (line/financial planning, compliance database, certified ERP connectors) are bounded by separate suite products, licensed data subscriptions or vendor certification programs — not by buildable app features — and each row states that reason.
