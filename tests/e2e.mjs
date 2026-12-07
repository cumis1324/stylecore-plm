/**
 * StyleCore PLM — end-to-end smoke tests (Playwright, headless Chromium).
 *
 * Prereqs: PostgreSQL migrated + seeded, production build running:
 *   npm run build && npm run start        (port 3000, or set BASE_URL)
 * Run:  npm run test:e2e
 *
 * Uses playwright-core with the locally cached Chromium build, so no
 * browser download is required.
 */
import { chromium } from "playwright-core";
import { existsSync, readdirSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";

const BASE = process.env.BASE_URL || "http://localhost:3000";

function findChromium() {
  if (process.env.CHROMIUM_PATH) return process.env.CHROMIUM_PATH;
  const cache = join(homedir(), ".cache", "ms-playwright");
  for (const dir of readdirSync(cache).sort().reverse()) {
    for (const sub of ["chrome-headless-shell-linux64/chrome-headless-shell", "chrome-linux64/chrome", "chrome-linux/chrome"]) {
      const p = join(cache, dir, sub);
      if (existsSync(p)) return p;
    }
  }
  throw new Error("No cached Chromium found under ~/.cache/ms-playwright");
}

const results = [];
function check(name, ok, extra = "") {
  results.push({ name, ok, extra });
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${extra ? ` — ${extra}` : ""}`);
}

const browser = await chromium.launch({ executablePath: findChromium(), args: ["--no-sandbox"] });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
const stamp = Date.now().toString().slice(-6);

try {
  // 1) Login as demo admin
  await page.goto(`${BASE}/login`, { waitUntil: "networkidle" });
  await page.locator('input[name="email"]').fill("admin@stylecore.demo");
  await page.locator('input[name="password"]').fill("admin123");
  await Promise.all([
    page.waitForURL((u) => !u.pathname.startsWith("/login"), { timeout: 15000 }).catch(() => null),
    page.locator('form:has(input[name="password"]) button[type="submit"]').click(),
  ]);
  check("login redirects to dashboard", page.url() === `${BASE}/`, page.url());
  // Section loading skeletons stream in first; wait for real content.
  await page.waitForFunction(() => /ACTIVE STYLES/i.test(document.body.innerText), null, { timeout: 15000 }).catch(() => {});
  const dashText = await page.locator("body").innerText();
  check("dashboard shows KPIs", /ACTIVE STYLES/i.test(dashText));

  // 2) Create a style
  await page.goto(`${BASE}/styles/new`, { waitUntil: "networkidle" });
  await page.locator('input[name="styleNumber"]').fill(`E2E-${stamp}`);
  await page.locator('input[name="name"]').fill("E2E Test Jacket");
  await page.locator('select[name="brand"]').selectOption({ index: 0 });
  const seasonSelect = page.locator('select[name="season"]');
  if (await seasonSelect.count()) await seasonSelect.selectOption({ index: 0 }).catch(() => {});
  const catSelect = page.locator('select[name="category"]');
  if (await catSelect.count()) await catSelect.selectOption({ index: 1 }).catch(() => {});
  await page.locator('input[name="targetPrice"]').fill("180");
  await page.locator('input[name="laborCost"]').fill("20");
  await page.locator('input[name="overheadCost"]').fill("8");
  await Promise.all([
    page.waitForURL(/\/styles\/\d+$/, { timeout: 15000 }).catch(() => null),
    page.locator('main button[type="submit"]').first().click(),
  ]);
  check("style created and detail opens", /\/styles\/\d+$/.test(new URL(page.url()).pathname), page.url());
  const styleUrl = page.url();

  // 3) BOM cost rollup visible: add a BOM line with the first material
  const matSelect = page.locator('select[name="materialId"]').first();
  if (await matSelect.count()) {
    const options = await matSelect.locator("option").all();
    let picked = false;
    for (const o of options) {
      const v = await o.getAttribute("value");
      if (v) { await matSelect.selectOption(v); picked = true; break; }
    }
    if (picked) {
      const form = matSelect.locator("xpath=ancestor::form[1]");
      const qty = form.locator('input[name="quantity"]');
      if (await qty.count()) await qty.fill("2");
      await Promise.all([
        page.waitForLoadState("networkidle").catch(() => null),
        form.locator('button[type="submit"]').first().click(),
      ]);
      await page.waitForTimeout(800);
    }
  }
  await page.waitForFunction(() => /BOM|Bill of Materials/i.test(document.body.innerText), null, { timeout: 15000 }).catch(() => {});
  const detailText = await page.locator("body").innerText();
  check("BOM section with cost rollup renders", /BOM|Bill of Materials/i.test(detailText) && /Total|Unit cost/i.test(detailText));

  // 4) Approval step advance: request an approval, then approve it as admin
  const approvalForm = page.locator('form:has(select[name="entityType"]), form:has(input[name="title"])').last();
  if (await approvalForm.count()) {
    const title = approvalForm.locator('input[name="title"]');
    if (await title.count()) await title.fill(`E2E approval ${stamp}`);
    await Promise.all([
      page.waitForLoadState("networkidle").catch(() => null),
      approvalForm.locator('button[type="submit"]').first().click(),
    ]);
    await page.waitForTimeout(800);
  }
  await page.goto(styleUrl, { waitUntil: "networkidle" });
  await page.waitForFunction(() => [...document.querySelectorAll("button")].some((b) => /Approve/i.test(b.textContent || "")), null, { timeout: 15000 }).catch(() => {});
  const approveBtn = page.locator('button:has-text("Approve")').first();
  if (await approveBtn.count()) {
    await Promise.all([
      page.waitForLoadState("networkidle").catch(() => null),
      approveBtn.click(),
    ]);
    await page.waitForTimeout(800);
    const after = await page.locator("body").innerText();
    check("approval decision recorded", /APPROVED|Approved|step 2|Step 2/i.test(after));
  } else {
    check("approval decision recorded", false, "no Approve button found on style page");
  }
} catch (e) {
  check("e2e run completed without exception", false, String(e).slice(0, 300));
} finally {
  await browser.close();
}

const failed = results.filter((r) => !r.ok);
console.log(`\n${results.length - failed.length}/${results.length} e2e checks passed`);
process.exit(failed.length ? 1 : 0);
