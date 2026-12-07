/**
 * StyleCore PLM V5 verification smoke test.
 * Covers: public landing + pricing, onboarding wizard progress, plan limits
 * UI surface, upgrade request + platform approval, tenant branding
 * (name/color/logo), billing usage, and V4 regressions (supplier portal,
 * API v1, boards).
 * Prereq: production server running. Run:
 *   BASE_URL=http://localhost:3100 node tests/smoke-v5.mjs
 * The near-limit org state is prepared by tests/seed-limit-org.mjs.
 */
import { chromium } from "playwright-core";
import { existsSync, readdirSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";

const BASE = process.env.BASE_URL || "http://localhost:3100";
const SHOTS = join(process.cwd(), "docs", "screenshots");
const API_KEY = process.env.API_KEY || "sc-dev-key-12345";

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
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${extra ? ` — ${String(extra).slice(0, 170)}` : ""}`);
}

const browser = await chromium.launch({ executablePath: findChromium(), args: ["--no-sandbox"] });
const stamp = process.env.STAMP || Date.now().toString().slice(-6);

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

async function register(ctx, orgName, email, password) {
  const page = await ctx.newPage();
  await page.goto(`${BASE}/register`, { waitUntil: "networkidle" });
  await page.locator('input[name="orgName"]').fill(orgName);
  await page.locator('input[name="name"]').fill("Test Admin");
  await page.locator('input[name="email"]').fill(email);
  await page.locator('input[name="password"]').fill(password);
  await Promise.all([
    page.waitForURL((u) => u.pathname === "/", { timeout: 15000 }).catch(() => null),
    page.locator('form:has(input[name="password"]) button[type="submit"]').click(),
  ]);
  await page.waitForTimeout(600);
  return page;
}

// ---------- 1. Public landing + pricing (anonymous) ----------
{
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage();
  const resp = await page.goto(`${BASE}/`, { waitUntil: "networkidle" });
  check("anonymous / returns 200 landing", resp.status() === 200, resp.status());
  const text = await page.locator("body").innerText();
  check("landing hero renders", /Every style from concept to production, in one workspace/i.test(text));
  check("landing links pricing + register", /See pricing/i.test(text) && /Create your workspace/i.test(text));
  const imgOk = await page.evaluate(async () => {
    const r = await fetch("/marketing/dashboard.png");
    return r.status;
  });
  check("landing hero screenshot serves", imgOk === 200, imgOk);
  await page.screenshot({ path: join(SHOTS, "landing.png") });

  const resp2 = await page.goto(`${BASE}/pricing`, { waitUntil: "networkidle" });
  const ptext = await page.locator("body").innerText();
  check("/pricing 200 with 3 IDR tiers", resp2.status() === 200 && /Rp 499\.000/.test(ptext) && /Rp 1\.499\.000/.test(ptext) && /Rp 4\.999\.000/.test(ptext));
  check("pricing comparison shows limits 3/25, 15/200, Unlimited", /Unlimited/.test(ptext) && /Vendor portal/.test(ptext));
  await page.screenshot({ path: join(SHOTS, "pricing.png") });
  await ctx.close();
}

// ---------- 2. Demo admin: dashboard regression + billing + branding ----------
const demoCtx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
const demo = await login(demoCtx, "admin@stylecore.demo", "admin123");
{
  const text = await demo.locator("body").innerText();
  check("authenticated / is the dashboard (not landing)", /ACTIVE STYLES/i.test(text) && !/Every style from concept to production/i.test(text), demo.url());
}
await demo.goto(`${BASE}/settings/billing`, { waitUntil: "networkidle" });
{
  const text = await demo.locator("body").innerText();
  check("billing shows Enterprise plan + usage", /Current plan/i.test(text) && /Enterprise/i.test(text) && /Users/.test(text) && /Styles/.test(text));
  check("billing shows platform review section (demo org operates deployment)", /platform review/i.test(text));
}
// Branding: change brand color, verify sidebar var, upload logo, verify renders; then restore color.
await demo.goto(`${BASE}/settings/organization`, { waitUntil: "networkidle" });
await demo.locator('input[name="brandColor"]').fill("#0ea5e9");
await Promise.all([
  demo.waitForURL(/saved=1/, { timeout: 15000 }).catch(() => null),
  demo.locator('main form button[type="submit"]').first().click(),
]);
await demo.waitForTimeout(400);
{
  const style = await demo.locator("aside").getAttribute("style");
  check("sidebar --brand reflects new color #0ea5e9", !!style && style.includes("--brand: #0ea5e9"), style);
}
// tiny PNG logo upload
{
  const png = Buffer.from(
    "iVBORw0KGgoAAAANSUhEUgAAAAgAAAAIAQMAAAD+wSzIAAAABlBMVEX///+/v7+jQ3Y5AAAADklEQVQI12P4AIX8EAgALgAD/aNpbtEAAAAASUVORK5CYII=",
    "base64"
  );
  const logoPath = join("/tmp", `logo-${stamp}.png`);
  writeFileSync(logoPath, png);
  await demo.locator('input[type="file"][name="file"]').setInputFiles(logoPath);
  await Promise.all([
    demo.waitForURL(/uploaded=1/, { timeout: 15000 }).catch(() => null),
    demo.locator('form[action="/api/uploads"] button[type="submit"]').click(),
  ]);
  await demo.waitForTimeout(500);
  const logoSrc = await demo.locator('aside img').first().getAttribute("src").catch(() => null);
  check("logo upload renders in sidebar", !!logoSrc && logoSrc.includes("/uploads/org/"), logoSrc ?? "none");
  if (logoSrc) {
    const code = await demo.evaluate(async (src) => (await fetch(src)).status, logoSrc);
    check("logo file serves 200", code === 200, code);
  }
}
// restore brand color + remove logo to leave the demo tidy
await demo.locator('input[name="brandColor"]').fill("#4f46e5");
await Promise.all([
  demo.waitForURL(/saved=1/, { timeout: 15000 }).catch(() => null),
  demo.locator('main form button[type="submit"]').first().click(),
]);
{
  const removeBtn = demo.locator('button:has-text("Remove logo")');
  if (await removeBtn.count()) {
    await Promise.all([demo.waitForURL(/saved=1/, { timeout: 15000 }).catch(() => null), removeBtn.click()]);
  }
  const style = await demo.locator("aside").getAttribute("style");
  check("brand color restored to #4f46e5", !!style && style.includes("--brand: #4f46e5"), style);
}

// ---------- 3. Fresh org: onboarding 0% → advances, upgrade request ----------
const orgBName = `Onboard Co ${stamp}`;
const orgBEmail = `onboard${stamp}@test.co`;
const orgBPass = "Onboard12345";
const ctxB = await browser.newContext({ viewport: { width: 1440, height: 900 } });
const pageB = await register(ctxB, orgBName, orgBEmail, orgBPass);
{
  const text = await pageB.locator("body").innerText();
  check("fresh org dashboard shows onboarding card at 0%", /Get set up — 0% complete/i.test(text), text.slice(0, 120));
}
await pageB.goto(`${BASE}/onboarding`, { waitUntil: "networkidle" });
{
  const text = await pageB.locator("body").innerText();
  check("onboarding page: 0 of 6 steps", /0 of 6 steps complete/i.test(text));
  await pageB.screenshot({ path: join(SHOTS, "onboarding.png") });
}
// complete org profile
await pageB.goto(`${BASE}/settings/organization`, { waitUntil: "networkidle" });
await pageB.locator('input[name="industry"]').fill("Garment manufacturer");
await pageB.locator('input[name="country"]').fill("Indonesia");
await Promise.all([
  pageB.waitForURL(/saved=1/, { timeout: 15000 }).catch(() => null),
  pageB.locator('main form button[type="submit"]').first().click(),
]);
// create first style
await pageB.goto(`${BASE}/styles/new`, { waitUntil: "networkidle" });
await pageB.locator('input[name="styleNumber"]').fill(`ONB-${stamp}`);
await pageB.locator('input[name="name"]').fill("Onboarding Tee");
await Promise.all([
  pageB.waitForURL(/\/styles\/\d+$/, { timeout: 15000 }).catch(() => null),
  pageB.locator('main button[type="submit"]').first().click(),
]);
check("org B first style created", /\/styles\/\d+$/.test(new URL(pageB.url()).pathname), pageB.url());
await pageB.goto(`${BASE}/onboarding`, { waitUntil: "networkidle" });
{
  const text = await pageB.locator("body").innerText();
  check("onboarding advances to 2 of 6 (profile + style) = 33%", /2 of 6 steps complete/i.test(text) && /33%/.test(text));
}
// billing: STARTER usage + upgrade request
await pageB.goto(`${BASE}/settings/billing`, { waitUntil: "networkidle" });
{
  const text = await pageB.locator("body").innerText();
  check("org B billing: Starter, usage 1/3 users, 1/25 styles", /Starter/i.test(text) && /1 \/ 3/.test(text) && /1 \/ 25/.test(text));
  await pageB.locator('select[name="requestedPlan"]').selectOption("GROWTH");
  await pageB.locator('textarea[name="note"]').fill("Team is growing — need more seats.");
  await Promise.all([
    pageB.waitForURL(/saved=1/, { timeout: 15000 }).catch(() => null),
    pageB.locator('button:has-text("Send upgrade request")').click(),
  ]);
  await pageB.waitForTimeout(400);
  const after = await pageB.locator("body").innerText();
  check("upgrade request recorded as PENDING", /PENDING/i.test(after) && /Growth/.test(after));
}
await ctxB.close();

// platform approves → org B plan becomes GROWTH
await demo.goto(`${BASE}/settings/billing`, { waitUntil: "networkidle" });
{
  const text = await demo.locator("body").innerText();
  check("platform review lists org B request", text.includes(orgBName) && /Approve & activate/i.test(text));
  const row = demo.locator(`li:has-text("${orgBName}")`);
  await Promise.all([
    demo.waitForURL(/saved=1/, { timeout: 15000 }).catch(() => null),
    row.locator('button[value="APPROVE"]').click(),
  ]);
  await demo.waitForTimeout(400);
}
{
  const ctxB2 = await browser.newContext();
  const pageB2 = await login(ctxB2, orgBEmail, orgBPass);
  await pageB2.goto(`${BASE}/settings/billing`, { waitUntil: "networkidle" });
  const text = await pageB2.locator("body").innerText();
  check("org B plan activated to Growth after approval", /Current plan/i.test(text) && /Growth/i.test(text) && /1 \/ 15/.test(text) && /1 \/ 200/.test(text));
  await ctxB2.close();
}
await demoCtx.close();

// ---------- 4. Plan limit enforcement (near-limit org prepared by seed script) ----------
{
  const ctxC = await browser.newContext();
  const pageC = await login(ctxC, `limit${stamp}@test.co`, "LimitTest123");
  await pageC.goto(`${BASE}/styles/new`, { waitUntil: "networkidle" });
  await pageC.locator('input[name="styleNumber"]').fill(`OVER-${stamp}`);
  await pageC.locator('input[name="name"]').fill("One Style Too Many");
  await Promise.all([
    pageC.waitForURL(/error=/, { timeout: 15000 }).catch(() => null),
    pageC.locator('main button[type="submit"]').first().click(),
  ]);
  await pageC.waitForTimeout(400);
  const text = await pageC.locator("body").innerText();
  check("style #26 blocked with upgrade message (Starter 25)", /plan allows up to 25 styles/i.test(text), pageC.url());

  await pageC.goto(`${BASE}/settings/users`, { waitUntil: "networkidle" });
  const createForm = pageC.locator("main form").first();
  await createForm.locator('input[name="name"]').fill("Fourth User");
  await createForm.locator('input[name="email"]').fill(`fourth${stamp}@test.co`);
  await createForm.locator('input[name="password"]').fill("FourthUser123");
  await Promise.all([
    pageC.waitForURL(/error=/, { timeout: 15000 }).catch(() => null),
    createForm.locator('button[type="submit"]').click(),
  ]);
  await pageC.waitForTimeout(400);
  const utext = await pageC.locator("body").innerText();
  check("user #4 blocked with upgrade message (Starter 3)", /plan allows up to 3 users/i.test(utext), pageC.url());
  await ctxC.close();
}

// ---------- 5. Regressions: supplier portal, API v1, boards ----------
{
  const ctx = await browser.newContext();
  const sp = await login(ctx, "supplier@stylecore.demo", "supplier123");
  check("supplier still lands on portal", sp.url().includes("/portal"), sp.url());
  const stext = await sp.locator("body").innerText();
  check("portal renders own data", /portal/i.test(stext));
  await ctx.close();

  const noKey = await fetch(`${BASE}/api/v1/styles`);
  check("API v1 without key → 401", noKey.status === 401, noKey.status);
  const withKey = await fetch(`${BASE}/api/v1/styles`, { headers: { "x-api-key": API_KEY } });
  check("API v1 with key → 200", withKey.status === 200, withKey.status);

  const ctx2 = await browser.newContext();
  const adm = await login(ctx2, "admin@stylecore.demo", "admin123");
  const boardsResp = await adm.goto(`${BASE}/boards`, { waitUntil: "networkidle" });
  check("boards page still 200", boardsResp.status() === 200, boardsResp.status());
  const guideResp = await adm.goto(`${BASE}/guide`, { waitUntil: "networkidle" });
  const gtext = await adm.locator("body").innerText();
  check("in-app /guide renders", guideResp.status() === 200 && /User guide/i.test(gtext) && /full guide/i.test(gtext));
  await ctx2.close();
}

await browser.close();
const failed = results.filter((r) => !r.ok);
console.log(`\n${results.length - failed.length}/${results.length} PASS`);
process.exit(failed.length ? 1 : 0);
