/**
 * StyleCore PLM — V7 smoke tests (Playwright, headless Chromium).
 * Covers: EN/ID locale switching + persistence, trade documents
 * (commercial invoice totals, packing list, certificate of origin),
 * PO trade-terms editing, and the generic ERP connector end-to-end
 * against a local receiver (test connection + pushes + SyncLog).
 *
 * Prereqs: PostgreSQL migrated + seeded, production build running on
 * BASE_URL (default http://localhost:3100). Run: node tests/smoke-v7.mjs
 */
import { chromium } from "playwright-core";
import { existsSync, readdirSync, readFileSync, rmSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import { spawn } from "node:child_process";
import { createHmac } from "node:crypto";

const BASE = process.env.BASE_URL || "http://localhost:3100";
const CAPTURE = "/tmp/erp-capture-v7.jsonl";
const ERP_KEY = "v7-test-secret";

function findChromium() {
  if (process.env.CHROMIUM_PATH) return process.env.CHROMIUM_PATH;
  const cache = join(homedir(), ".cache", "ms-playwright");
  for (const dir of readdirSync(cache).sort().reverse()) {
    for (const sub of ["chrome-headless-shell-linux64/chrome-headless-shell", "chrome-linux64/chrome", "chrome-linux/chrome"]) {
      const p = join(cache, dir, sub);
      if (existsSync(p)) return p;
    }
  }
  throw new Error("No cached Chromium found");
}

const results = [];
function check(name, ok, extra = "") {
  results.push({ name, ok });
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${extra ? ` — ${extra}` : ""}`);
}

// start ERP receiver
rmSync(CAPTURE, { force: true });
const receiver = spawn("node", ["tests/erp-receiver.mjs", "4577", CAPTURE], { cwd: process.cwd(), stdio: "ignore" });
await new Promise((r) => setTimeout(r, 800));

const browser = await chromium.launch({ executablePath: findChromium(), args: ["--no-sandbox"] });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });

try {
  // login
  await page.goto(`${BASE}/login`, { waitUntil: "networkidle" });
  await page.locator('input[name="email"]').fill("admin@stylecore.demo");
  await page.locator('input[name="password"]').fill("admin123");
  await Promise.all([
    page.waitForURL((u) => !u.pathname.startsWith("/login"), { timeout: 15000 }).catch(() => null),
    page.locator('form:has(input[name="password"]) button[type="submit"]').click(),
  ]);
  check("login → dashboard", page.url() === `${BASE}/`);

  // --- locale: EN → ID flips nav and persists ---
  // Section loading skeletons stream in first; wait for real nav content.
  await page.waitForFunction(() => document.body.innerText.includes("Purchase Orders"), null, { timeout: 15000 }).catch(() => {});
  let body = await page.locator("body").innerText();
  check("nav starts in English", body.includes("Purchase Orders") && body.includes("Settings"));
  await Promise.all([
    page.waitForLoadState("networkidle").catch(() => null),
    page.locator('aside button[name="locale"][value="id"]').click({ force: true }),
  ]);
  await page.waitForTimeout(800);
  body = await page.locator("body").innerText();
  check("nav flips to Indonesian", body.includes("Pesanan Pembelian") && body.includes("Pengaturan"), body.includes("Dasbor") ? "Dasbor visible" : "no Dasbor");
  check("dashboard headings in Indonesian", body.includes("Selamat datang kembali") && /style aktif/i.test(body));
  check("lifecycle labels in Indonesian", body.includes("Dalam Produksi") || body.includes("Kalkulasi Biaya") || body.includes("Konsep"));
  await page.goto(`${BASE}/styles`, { waitUntil: "networkidle" });
  body = await page.locator("body").innerText();
  check("locale persists on /styles", body.includes("Pengaturan") && body.includes("data master produk"));
  await page.goto(`${BASE}/samples`, { waitUntil: "networkidle" });
  body = await page.locator("body").innerText();
  check("status labels translated on samples", /Diminta|Dalam Produksi|Diajukan/.test(body));
  // back to EN
  await Promise.all([
    page.waitForLoadState("networkidle").catch(() => null),
    page.locator('aside button[name="locale"][value="en"]').click({ force: true }),
  ]);
  await page.waitForTimeout(800);
  body = await page.locator("body").innerText();
  check("nav flips back to English", body.includes("Purchase Orders") && body.includes("Settings"));

  // --- trade documents ---
  await page.goto(`${BASE}/orders`, { waitUntil: "networkidle" });
  const cards = await page.locator("text=PO-2601").count();
  check("orders page lists PO-2601", cards > 0);
  // navigate via the orders list: collect all invoice links, open each card's own link
  const invoiceLink = page.locator("div.rounded-xl", { hasText: "PO-2601" }).locator('a[href$="/invoice"]').first();
  await invoiceLink.click();
  await page.waitForLoadState("networkidle");
  body = await page.locator("body").innerText();
  check("invoice renders for PO-2601", page.url().includes("/invoice") && body.includes("COMMERCIAL INVOICE"), page.url());
  check("invoice doc number format", /INV-PO-2601-\d{8}/.test(body));
  // PO-2601: 2500 pcs × $14.60 = $36,500.00
  check("invoice total matches hand math ($36,500.00)", body.includes("$36,500.00"), body.match(/Total[\s\S]{0,60}/)?.[0] || "");
  check("invoice shows per-size lines", body.includes("900") && body.includes("$13,140.00"));
  check("invoice shows incoterm + payment terms", body.includes("FOB") && body.includes("T/T 30 days after B/L"));

  const invUrl = page.url();
  const poBase = invUrl.replace(/\/invoice$/, "");
  const plRes = await page.goto(`${BASE}${poBase.replace(BASE, "")}/packing-list`, { waitUntil: "networkidle" });
  body = await page.locator("body").innerText();
  check("packing list renders", plRes.status() === 200 && body.includes("PACKING LIST") && body.includes("2,500"));
  const cooRes = await page.goto(`${BASE}${poBase.replace(BASE, "")}/certificate-of-origin`, { waitUntil: "networkidle" });
  body = await page.locator("body").innerText();
  check("certificate of origin renders", cooRes.status() === 200 && body.includes("CERTIFICATE OF ORIGIN") && body.includes("Indonesia"));

  // --- trade terms edit persists ---
  await page.goto(`${BASE}/orders`, { waitUntil: "networkidle" });
  const po3Card = page.locator("div.rounded-xl", { hasText: "PO-2603" }).first();
  await po3Card.locator('input[name="paymentTerms"]').fill("T/T 45 days after B/L date");
  await Promise.all([
    page.waitForLoadState("networkidle").catch(() => null),
    po3Card.locator('button[type="submit"]', { hasText: "Save terms" }).click(),
  ]);
  await page.waitForTimeout(600);
  const val = await page.locator("div.rounded-xl", { hasText: "PO-2603" }).first().locator('input[name="paymentTerms"]').inputValue();
  check("trade terms edit persists", val === "T/T 45 days after B/L date", val);

  // --- ERP integration ---
  await page.goto(`${BASE}/settings/integrations`, { waitUntil: "networkidle" });
  body = await page.locator("body").innerText();
  check("integrations page renders", body.includes("ERP integration") && body.includes("generic JSON connector"));
  await page.locator('input[name="baseUrl"]').fill("http://localhost:4577/erp");
  await page.locator('input[name="apiKey"]').fill(ERP_KEY);
  await page.locator('input[name="enabled"]').check();
  await Promise.all([
    page.waitForLoadState("networkidle").catch(() => null),
    page.locator('button[type="submit"]', { hasText: "Save configuration" }).click(),
  ]);
  await page.waitForTimeout(600);
  await Promise.all([
    page.waitForLoadState("networkidle").catch(() => null),
    page.locator('button[type="submit"]', { hasText: "Test connection" }).click(),
  ]);
  await page.waitForTimeout(1000);
  body = await page.locator("body").innerText();
  check("connection test logged SUCCESS", body.includes("Connection test") && body.includes("SUCCESS"));
  await Promise.all([
    page.waitForLoadState("networkidle").catch(() => null),
    page.locator('button[type="submit"]', { hasText: "Push styles" }).click(),
  ]);
  await page.waitForTimeout(1000);
  await Promise.all([
    page.waitForLoadState("networkidle").catch(() => null),
    page.locator('button[type="submit"]', { hasText: "Push purchase orders" }).click(),
  ]);
  await page.waitForTimeout(1000);
  body = await page.locator("body").innerText();
  check("pushes logged in SyncLog", (body.match(/SUCCESS/g) || []).length >= 3, `${(body.match(/SUCCESS/g) || []).length} SUCCESS entries`);
  check("sync log shows style + PO pushes", body.includes("Push · Styles") && body.includes("Push · Purchase orders"));

  const captured = readFileSync(CAPTURE, "utf8").trim().split("\n").map((l) => JSON.parse(l));
  const testPing = captured.find((c) => c.event === "erp.test");
  const stylePush = captured.find((c) => c.event === "erp.push" && c.body.includes('"styles"'));
  const poPush = captured.find((c) => c.event === "erp.push" && c.body.includes('"purchaseOrders"'));
  check("receiver captured test ping", !!testPing);
  check("receiver captured styles push with data", !!stylePush && stylePush.body.includes("AN-2601"));
  check("receiver captured PO push with data", !!poPush && poPush.body.includes("PO-2601"));
  const sigOk = stylePush && stylePush.signature === createHmac("sha256", ERP_KEY).update(stylePush.body).digest("hex");
  check("push signature is valid HMAC of the body", !!sigOk);
  check("receiver saw the API key header", !!stylePush && stylePush.apiKey === ERP_KEY);
} finally {
  await browser.close();
  receiver.kill();
}

const failed = results.filter((r) => !r.ok);
console.log(`\n${results.length - failed.length}/${results.length} PASS`);
process.exit(failed.length ? 1 : 0);
