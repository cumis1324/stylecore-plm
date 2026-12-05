/**
 * StyleCore PLM V4 verification smoke test (not part of the shipped suites).
 * Covers: registration + tenant isolation, permission enforcement, account
 * lockout, password policy, audit log, backup export/delete/restore,
 * supplier portal, and V3 regressions (boards, API v1, DPP).
 * Run against the production server:  BASE_URL=http://localhost:3100 node tests/smoke-v4.mjs
 */
import { chromium } from "playwright-core";
import { existsSync, readdirSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";

const BASE = process.env.BASE_URL || "http://localhost:3100";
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
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${extra ? ` — ${String(extra).slice(0, 160)}` : ""}`);
}

const browser = await chromium.launch({ executablePath: findChromium(), args: ["--no-sandbox"] });
const stamp = Date.now().toString().slice(-6);

async function login(ctx, email, password) {
  const page = await ctx.newPage();
  await page.goto(`${BASE}/login`, { waitUntil: "networkidle" });
  await page.locator('input[name="email"]').fill(email);
  await page.locator('input[name="password"]').fill(password);
  await Promise.all([
    page.waitForURL((u) => !u.pathname.startsWith("/login"), { timeout: 15000 }).catch(() => null),
    page.locator('form:has(input[name="password"]) button[type="submit"]').click(),
  ]);
  await page.waitForTimeout(600);
  return page;
}

// ---------- 1. Password policy on register ----------
{
  const ctx = await browser.newContext();
  const page = await ctx.newPage();
  await page.goto(`${BASE}/register`, { waitUntil: "networkidle" });
  await page.locator('input[name="orgName"]').fill(`Weak Co ${stamp}`);
  await page.locator('input[name="name"]').fill("Weak User");
  await page.locator('input[name="email"]').fill(`weak${stamp}@test.co`);
  await page.locator('input[name="password"]').fill("weakpass");
  await Promise.all([
    page.waitForURL(/\/register\?error=/, { timeout: 10000 }).catch(() => null),
    page.locator('form:has(input[name="password"]) button[type="submit"]').click(),
  ]);
  const t = await page.locator("body").innerText();
  check("password policy rejects weak password on register", /Password must contain/i.test(t), page.url());
  await ctx.close();
}

// ---------- 2. Register a fresh org: onboarding + isolation ----------
let demoStyleId = 1;
{
  const ctx = await browser.newContext();
  const page = await ctx.newPage();
  await page.goto(`${BASE}/register`, { waitUntil: "networkidle" });
  await page.locator('input[name="orgName"]').fill(`Isolation Co ${stamp}`);
  await page.locator('input[name="name"]').fill("Iso Admin");
  await page.locator('input[name="email"]').fill(`iso${stamp}@test.co`);
  await page.locator('input[name="password"]').fill("Isolation123");
  await Promise.all([
    page.waitForURL((u) => u.pathname === "/", { timeout: 15000 }).catch(() => null),
    page.locator('form:has(input[name="password"]) button[type="submit"]').click(),
  ]);
  await page.waitForTimeout(800);
  const dash = await page.locator("body").innerText();
  check("new org lands on dashboard with onboarding checklist", /Getting started/i.test(dash), page.url());
  await page.goto(`${BASE}/styles`, { waitUntil: "networkidle" });
  const stylesText = await page.locator("body").innerText();
  check("new org sees zero demo styles", !/AN-2601/.test(stylesText));
  const resp = await page.goto(`${BASE}/styles/${demoStyleId}`, { waitUntil: "networkidle" });
  const body = await page.locator("body").innerText();
  check("direct URL to demo-org style is blocked (404)", resp.status() === 404 || /not found|404/i.test(body), `status=${resp.status()}`);
  await ctx.close();
}

// ---------- 3. Demo admin: regression + audit ----------
const adminCtx = await browser.newContext();
const admin = await login(adminCtx, "admin@stylecore.demo", "admin123");
{
  const t = await admin.locator("body").innerText();
  check("demo admin dashboard loads with KPIs", /ACTIVE STYLES/i.test(t));
  await admin.goto(`${BASE}/settings/audit`, { waitUntil: "networkidle" });
  const audit = await admin.locator("body").innerText();
  check("audit log shows LOGIN entries", /LOGIN/.test(audit) && /Audit log/i.test(audit));
  await admin.goto(`${BASE}/settings/users`, { waitUntil: "networkidle" });
  const users = await admin.locator("body").innerText();
  check("user admin lists org users incl. supplier", /supplier@stylecore\.demo/.test(users) && /Ava Prameswari/.test(users));
  check("user admin does NOT list other org's admin", !/baliapparel\.co/.test(users));
}

// ---------- 4. Permission enforcement: merch loses REPORTS ----------
{
  await admin.goto(`${BASE}/settings/permissions`, { waitUntil: "networkidle" });
  const sel = admin.locator('select[name="perm_MERCHANDISER_REPORTS"]');
  check("permissions matrix renders", (await sel.count()) === 1);
  await sel.selectOption("NONE");
  await Promise.all([
    admin.waitForURL(/\/settings\/permissions\?saved=1/, { timeout: 10000 }).catch(() => null),
    admin.locator('button:has-text("Save permissions")').click(),
  ]);
  const merchCtx = await browser.newContext();
  const merch = await login(merchCtx, "merch@stylecore.demo", "merch123");
  await merch.goto(`${BASE}/reports`, { waitUntil: "networkidle" });
  check("view/NONE permission blocks /reports with redirect", merch.url().includes("forbidden=reports"), merch.url());
  const mt = await merch.locator("body").innerText();
  check("forbidden notice shown on dashboard", /don't have access/i.test(mt));
  await merchCtx.close();
  // restore default
  await admin.goto(`${BASE}/settings/permissions`, { waitUntil: "networkidle" });
  await admin.locator('select[name="perm_MERCHANDISER_REPORTS"]').selectOption("VIEW");
  await Promise.all([
    admin.waitForURL(/saved=1/, { timeout: 10000 }).catch(() => null),
    admin.locator('button:has-text("Save permissions")').click(),
  ]);
  check("permissions restored (merch REPORTS=VIEW)", admin.url().includes("saved=1"));
}

// ---------- 5. Lockout after 5 failed logins ----------
{
  // create a throwaway user as admin
  await admin.goto(`${BASE}/settings/users`, { waitUntil: "networkidle" });
  const form = admin.locator('form:has(input[name="email"])').first();
  await form.locator('input[name="name"]').fill("Lock Test");
  await form.locator('input[name="email"]').fill(`lock${stamp}@test.co`);
  await form.locator('select[name="role"]').selectOption("DESIGNER");
  await form.locator('input[name="password"]').fill("LockTest123");
  await Promise.all([
    admin.waitForURL(/saved=1/, { timeout: 10000 }).catch(() => null),
    form.locator('button[type="submit"]').click(),
  ]);
  check("admin created throwaway user", admin.url().includes("saved=1"), admin.url());

  const ctx = await browser.newContext();
  const page = await ctx.newPage();
  let lockedMsg = false;
  for (let i = 0; i < 5; i++) {
    await page.goto(`${BASE}/login`, { waitUntil: "networkidle" });
    await page.locator('input[name="email"]').fill(`lock${stamp}@test.co`);
    await page.locator('input[name="password"]').fill("WrongPass999");
    await Promise.all([
      page.waitForURL(/\/login\?error=/, { timeout: 10000 }).catch(() => null),
      page.locator('form:has(input[name="password"]) button[type="submit"]').click(),
    ]);
    const t = await page.locator("body").innerText();
    if (/locked/i.test(t)) lockedMsg = true;
  }
  check("account locks after 5 failed logins", lockedMsg);
  // correct password must now be refused too
  await page.goto(`${BASE}/login`, { waitUntil: "networkidle" });
  await page.locator('input[name="email"]').fill(`lock${stamp}@test.co`);
  await page.locator('input[name="password"]').fill("LockTest123");
  await Promise.all([
    page.waitForURL(/\/login/, { timeout: 10000 }).catch(() => null),
    page.locator('form:has(input[name="password"]) button[type="submit"]').click(),
  ]);
  await page.waitForTimeout(500);
  check("correct password refused while locked", page.url().includes("/login"), page.url());
  await ctx.close();
}

// ---------- 6. Backup export -> create+delete style -> restore ----------
{
  const cookies = await adminCtx.cookies();
  const cookieHeader = cookies.map((c) => `${c.name}=${c.value}`).join("; ");
  const res = await fetch(`${BASE}/api/backup/export`, { headers: { Cookie: cookieHeader } });
  const backupText = await res.text();
  let backupOk = false;
  try {
    const j = JSON.parse(backupText);
    backupOk = j.app === "stylecore-plm" && j.data.styles.length >= 9 && j.org.slug === "stylecore-demo";
  } catch { /* not json */ }
  check("backup export returns org JSON (slug stylecore-demo, >=9 styles)", res.status === 200 && backupOk, `status=${res.status}`);

  // create a marker style
  await admin.goto(`${BASE}/styles/new`, { waitUntil: "networkidle" });
  await admin.locator('input[name="styleNumber"]').fill(`BK-${stamp}`);
  await admin.locator('input[name="name"]').fill("Backup Marker Style");
  await admin.locator('select[name="brand"]').selectOption({ index: 0 });
  await admin.locator('select[name="season"]').selectOption({ index: 0 }).catch(() => {});
  await admin.locator('select[name="category"]').selectOption({ index: 1 }).catch(() => {});
  await Promise.all([
    admin.waitForURL(/\/styles\/\d+$/, { timeout: 15000 }).catch(() => null),
    admin.locator('main button[type="submit"]').first().click(),
  ]);
  check("marker style created", /\/styles\/\d+$/.test(new URL(admin.url()).pathname), admin.url());

  // export again (now includes marker), then bulk-delete the marker
  const res2 = await fetch(`${BASE}/api/backup/export`, { headers: { Cookie: cookieHeader } });
  const backup2 = await res2.text();
  writeFileSync("/tmp/smoke-backup.json", backup2);
  check("second backup contains marker style", backup2.includes(`BK-${stamp}`));
  await admin.goto(`${BASE}/styles`, { waitUntil: "networkidle" });
  const row = admin.locator(`tr:has-text("BK-${stamp}")`).first();
  await row.locator('input[type="checkbox"]').check();
  const bulkForm = admin.locator('form:has(select[name="bulkOp"])').first();
  if (await bulkForm.count()) {
    await bulkForm.locator('select[name="bulkOp"]').selectOption("DELETE");
    admin.once("dialog", (d) => d.accept());
    await Promise.all([
      admin.waitForLoadState("networkidle").catch(() => null),
      bulkForm.locator('button[type="submit"]').click(),
    ]);
    await admin.waitForTimeout(800);
  }
  await admin.goto(`${BASE}/styles`, { waitUntil: "networkidle" });
  let listText = await admin.locator("body").innerText();
  check("marker style deleted via bulk action", !listText.includes(`BK-${stamp}`));

  // restore
  await admin.goto(`${BASE}/settings/backup`, { waitUntil: "networkidle" });
  await admin.locator('input[name="file"]').setInputFiles("/tmp/smoke-backup.json");
  await admin.locator('input[name="confirm"]').fill("RESTORE");
  await Promise.all([
    admin.waitForURL(/\/settings\/backup\?saved=/, { timeout: 30000 }).catch(() => null),
    admin.locator('button:has-text("Restore backup")').click(),
  ]);
  check("restore reports success", admin.url().includes("saved="), decodeURIComponent(admin.url()).slice(0, 160));
  await admin.goto(`${BASE}/styles`, { waitUntil: "networkidle" });
  listText = await admin.locator("body").innerText();
  check("marker style is back after restore", listText.includes(`BK-${stamp}`));
}

// ---------- 7. Supplier portal + V3 regressions ----------
{
  const ctx = await browser.newContext();
  const sup = await login(ctx, "supplier@stylecore.demo", "supplier123");
  check("supplier lands on /portal", sup.url().includes("/portal"), sup.url());
  const pt = await sup.locator("body").innerText();
  check("portal shows own supplier data", /Garment Indo Prima/i.test(pt));
  await sup.goto(`${BASE}/styles`, { waitUntil: "networkidle" });
  check("supplier blocked from /styles (redirect to portal)", sup.url().includes("/portal"), sup.url());
  await ctx.close();

  const noKey = await fetch(`${BASE}/api/v1/styles`);
  check("API v1 without key -> 401", noKey.status === 401, `status=${noKey.status}`);
  const withKey = await fetch(`${BASE}/api/v1/styles`, { headers: { "x-api-key": API_KEY } });
  const apiJson = await withKey.json().catch(() => ({}));
  const apiText = JSON.stringify(apiJson);
  check("API v1 with key -> 200 + demo org styles only", withKey.status === 200 && apiText.includes("AN-2601") && !apiText.includes("BA-1001"), `status=${withKey.status}`);

  await admin.goto(`${BASE}/boards`, { waitUntil: "networkidle" });
  const bt = await admin.locator("body").innerText();
  check("visual boards still work", /Range Review/i.test(bt));
  const firstStyleId = apiJson.data?.[0]?.id ?? 1;
  const dppResp = await admin.goto(`${BASE}/dpp/${firstStyleId}`, { waitUntil: "networkidle" });
  const dppText = await admin.locator("body").innerText();
  const qrCount = await admin.locator('img[src^="data:image"]').count();
  check("DPP page renders with QR image", dppResp.status() === 200 && qrCount >= 1, `qr=${qrCount}`);
  check("DPP shows sustainability content", /carbon|CO2e|sustainab/i.test(dppText));
}

await browser.close();
const failed = results.filter((r) => !r.ok);
console.log(`\n${results.length - failed.length}/${results.length} V4 smoke checks passed`);
process.exit(failed.length ? 1 : 0);
