/**
 * StyleCore PLM V6 verification smoke test.
 * Covers: global search, @mentions → notification, iCal export, sample
 * measurement evaluation display, supplier scorecard, season carryover form,
 * change requests, 2FA settings UI, API admin + OpenAPI docs, Google button
 * hidden when unconfigured, PWA manifest, tech pack Excel export.
 * Prereq: production server running. Run:
 *   BASE_URL=http://localhost:3100 node tests/smoke-v6.mjs
 */
import { chromium } from "playwright-core";
import { existsSync, readdirSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";

const BASE = process.env.BASE_URL || "http://localhost:3100";
const SHOTS = join(process.cwd(), "docs", "screenshots");

function findChromium() {
  const cache = join(homedir(), ".cache", "ms-playwright");
  for (const dir of readdirSync(cache).sort().reverse()) {
    for (const sub of ["chrome-headless-shell-linux64/chrome-headless-shell", "chrome-linux64/chrome"]) {
      const p = join(cache, dir, sub);
      if (existsSync(p)) return p;
    }
  }
  throw new Error("no cached chromium");
}

const results = [];
function check(name, ok, extra = "") {
  results.push({ name, ok });
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${extra ? ` — ${String(extra).slice(0, 160)}` : ""}`);
}

const browser = await chromium.launch({ executablePath: findChromium(), args: ["--no-sandbox"] });

async function login(ctx, email, password) {
  const page = await ctx.newPage();
  await page.goto(`${BASE}/login`, { waitUntil: "networkidle" });
  await page.locator('input[name="email"]').fill(email);
  await page.locator('input[name="password"]').fill(password);
  await Promise.all([
    page.waitForURL((u) => !u.pathname.startsWith("/login"), { timeout: 15000 }).catch(() => null),
    page.locator('form:has(input[name="password"]) button[type="submit"]').click(),
  ]);
  await page.waitForTimeout(500);
  return page;
}

const ctx = await browser.newContext();
const page = await login(ctx, "admin@stylecore.demo", "admin123");
check("admin login → dashboard", page.url() === `${BASE}/`, page.url());

// Google button hidden when unconfigured
const loginHtml = await (await fetch(`${BASE}/login`)).text();
check("Google button hidden when unconfigured", !/Continue with Google/i.test(loginHtml));

// Global search
await page.goto(`${BASE}/search?q=AN-2601`, { waitUntil: "networkidle" });
let text = await page.locator("body").innerText();
check("search finds style AN-2601", /AN-2601/.test(text));
check("search groups results", /Styles/i.test(text) && /Samples/i.test(text));
await page.screenshot({ path: join(SHOTS, "search.png") });
await page.goto(`${BASE}/search?q=FAB`, { waitUntil: "networkidle" });
text = await page.locator("body").innerText();
check("search finds materials by code", /FAB-/.test(text) && /Materials/i.test(text));

// iCal export (session cookie via context request)
const ics = await ctx.request.get(`${BASE}/api/calendar.ics`);
const icsBody = await ics.text();
check("iCal feed 200 + VEVENTs", ics.status() === 200 && /BEGIN:VCALENDAR/.test(icsBody) && (icsBody.match(/BEGIN:VEVENT/g) || []).length >= 10, `${(icsBody.match(/BEGIN:VEVENT/g) || []).length} events`);
const noAuth = await fetch(`${BASE}/api/calendar.ics`);
check("iCal without session → 401", noAuth.status === 401, noAuth.status);

// Sample measurement evaluation display (seeded: FIT sample of AN-2601 has a FAIL point)
await page.goto(`${BASE}/samples`, { waitUntil: "networkidle" });
// Section loading skeletons stream in first; wait for real content.
await page.waitForFunction(() => /Measurements:/.test(document.body.innerText), null, { timeout: 15000 }).catch(() => {});
text = await page.locator("body").innerText();
check("samples page shows measurement result", /Measurements:/.test(text) && /(Pass|Fail)/.test(text));

// Supplier scorecard
const supList = await page.goto(`${BASE}/suppliers`, { waitUntil: "networkidle" });
check("suppliers page 200", supList.status() === 200);
const scoreLink = page.locator('a[href*="/suppliers/"]:has-text("Scorecard")').first();
await scoreLink.click();
await page.waitForLoadState("networkidle");
text = await page.locator("body").innerText();
check("supplier scorecard renders composite", /Scorecard/i.test(text) && /Composite/i.test(text), page.url());

// Season carryover form on line plan
await page.goto(`${BASE}/line-plan`, { waitUntil: "networkidle" });
text = await page.locator("body").innerText();
check("line plan has season carryover", /carryover/i.test(text));

// Change requests
const cr = await page.goto(`${BASE}/change-requests`, { waitUntil: "networkidle" });
text = await page.locator("body").innerText();
check("change requests page + seeded items", cr.status() === 200 && /Change request/i.test(text) && /(pending|approved|applied)/i.test(text));
await page.screenshot({ path: join(SHOTS, "change-requests.png") });

// 2FA settings UI
const sec = await page.goto(`${BASE}/settings/security`, { waitUntil: "networkidle" });
text = await page.locator("body").innerText();
check("security settings: 2FA enrollment offered", sec.status() === 200 && /two-factor|2FA|authenticator/i.test(text));
await page.screenshot({ path: join(SHOTS, "settings.png") });

// API admin + OpenAPI
const apiAdmin = await page.goto(`${BASE}/settings/api`, { waitUntil: "networkidle" });
text = await page.locator("body").innerText();
check("settings/api: keys + webhooks UI", apiAdmin.status() === 200 && /API keys/i.test(text) && /Webhook/i.test(text));
const spec = await ctx.request.get(`${BASE}/api/openapi.json`);
const specJson = await spec.json().catch(() => null);
check("openapi.json valid + paths", spec.status() === 200 && !!specJson?.paths?.["/api/v1/styles"], spec.status());
const docs = await page.goto(`${BASE}/api-docs`, { waitUntil: "networkidle" });
text = await page.locator("body").innerText();
check("api-docs page lists endpoints", docs.status() === 200 && /\/api\/v1\/styles/.test(text));

// PWA
const man = await fetch(`${BASE}/manifest.webmanifest`);
const manJson = await man.json().catch(() => null);
check("PWA manifest valid", man.status === 200 && manJson?.name === "StyleCore PLM" && (manJson.icons || []).length >= 2);
const off = await fetch(`${BASE}/offline.html`);
check("offline fallback serves", off.status === 200);

// Tech pack Excel export (first style id from API via page fetch)
const stylesHtml = await page.evaluate(async () => {
  const r = await fetch("/api/v1/styles?limit=1", { headers: { "x-api-key": "sc-dev-key-12345" } });
  return r.json();
});
const firstStyle = stylesHtml?.data?.[0] || stylesHtml?.[0];
if (firstStyle?.id) {
  const xlsx = await ctx.request.get(`${BASE}/api/export/techpack/${firstStyle.id}`);
  const buf = await xlsx.body();
  check("tech pack xlsx export (PK magic)", xlsx.status() === 200 && buf[0] === 0x50 && buf[1] === 0x4b, xlsx.status());
} else {
  check("tech pack xlsx export (PK magic)", false, "no style from API");
}

// @mentions: merchandiser comments mentioning @Ava on first style; admin inbox shows it
const styleId = firstStyle?.id;
if (styleId) {
  const ctxM = await browser.newContext();
  const mp = await login(ctxM, "merch@stylecore.demo", "merch123");
  await mp.goto(`${BASE}/styles/${styleId}`, { waitUntil: "networkidle" });
  const box = mp.locator('textarea[name="body"]').first();
  await box.fill("Smoke V6: @Ava Prameswari please review this fit note.");
  await Promise.all([
    mp.waitForLoadState("networkidle").catch(() => null),
    mp.locator('form:has(textarea[name="body"]) button[type="submit"]').first().click(),
  ]);
  await mp.waitForTimeout(800);
  await ctxM.close();
  await page.goto(`${BASE}/inbox`, { waitUntil: "networkidle" });
  text = await page.locator("body").innerText();
  check("mention creates inbox notification for Ava (admin)", /mentioned you/i.test(text) || /Smoke V6/.test(text));
} else {
  check("mention creates inbox notification for Ava (admin)", false, "no style id");
}

await ctx.close();
await browser.close();
const failed = results.filter((r) => !r.ok);
console.log(`\n${results.length - failed.length}/${results.length} V6 smoke checks passed`);
process.exit(failed.length ? 1 : 0);
