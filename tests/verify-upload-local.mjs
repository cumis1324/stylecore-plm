/**
 * Local-mode upload regression (Gate 2 evidence for the Vercel upload fix).
 * Prereqs: production build running on BASE_URL with seeded demo data,
 * BLOB_READ_WRITE_TOKEN UNSET (local disk mode).
 * Logs in as the demo admin, uploads a PNG through the real Attachments form
 * on a style page, then asserts: redirect carried uploaded=1, the attachment
 * <img> renders with a /uploads/... src, and the file exists on disk.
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
  throw new Error("No cached Chromium found");
}

let failures = 0;
const check = (name, ok, extra = "") => {
  if (!ok) failures++;
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${extra ? ` — ${extra}` : ""}`);
};

// 1×1 transparent PNG
const PNG = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8Xw8AAwMCAO+ip1sAAAAASUVORK5CYII=",
  "base64"
);
const { writeFileSync } = await import("node:fs");
writeFileSync("/tmp/upload-probe.png", PNG);

const browser = await chromium.launch({ executablePath: findChromium(), args: ["--no-sandbox"] });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
try {
  await page.goto(`${BASE}/login`, { waitUntil: "networkidle" });
  await page.locator('input[name="email"]').fill("admin@stylecore.demo");
  await page.locator('input[name="password"]').fill("admin123");
  await Promise.all([
    page.waitForURL((u) => !u.pathname.startsWith("/login"), { timeout: 15000 }),
    page.locator('form:has(input[name="password"]) button[type="submit"]').click(),
  ]);
  check("login as demo admin", true, page.url());

  await page.goto(`${BASE}/styles`, { waitUntil: "networkidle" });
  const href = await page.getAttribute('a[href^="/styles/"]:not([href="/styles/new"])', "href");
  await page.goto(`${BASE}${href}`, { waitUntil: "networkidle" });
  check("style detail opened", true, href);

  const fileInput = page.locator('form[action="/api/uploads"] input[type="file"]').first();
  await fileInput.setInputFiles("/tmp/upload-probe.png");
  await Promise.all([
    page.waitForURL(/uploaded=1/, { timeout: 20000 }),
    page.locator('form[action="/api/uploads"] button[type="submit"]').first().click(),
  ]);
  check("upload POST redirects with uploaded=1", true, page.url());

  await page.waitForSelector('img[src^="/uploads/style/"]', { timeout: 10000 });
  const src = await page.getAttribute('img[src^="/uploads/style/"]', "src");
  check("attachment renders with local /uploads src", Boolean(src), src ?? "");

  const diskPath = join(process.cwd(), "public", src.replace(/^\//, ""));
  check("file exists on local disk", existsSync(diskPath), diskPath);

  const served = await page.request.get(`${BASE}${src}`);
  check("stored file served with 200", served.status() === 200, `status ${served.status()}`);
} finally {
  await browser.close();
}
console.log(failures === 0 ? "ALL PASS" : `${failures} FAILURE(S)`);
process.exit(failures === 0 ? 0 : 1);
