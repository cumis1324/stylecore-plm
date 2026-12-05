/**
 * Prepares the near-limit organization used by tests/smoke-v5.mjs:
 * a STARTER org already at both limits (25 styles, 3 users) so the smoke
 * test can watch the 26th style / 4th user get blocked with an upgrade
 * message. Run with the same STAMP as the smoke run:
 *   STAMP=123456 node --env-file=.env tests/seed-limit-org.mjs
 */
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const stamp = process.env.STAMP;
if (!stamp) throw new Error("STAMP env required");
const prisma = new PrismaClient();

const org = await prisma.organization.create({
  data: { name: `Limit Test Co ${stamp}`, slug: `limit-test-${stamp}`, plan: "STARTER" },
});
const hash = bcrypt.hashSync("LimitTest123", 10);
await prisma.user.create({
  data: { orgId: org.id, name: "Limit Admin", email: `limit${stamp}@test.co`, password: hash, role: "ADMIN" },
});
await prisma.user.create({
  data: { orgId: org.id, name: "Limit Merch", email: `limitm${stamp}@test.co`, password: hash, role: "MERCHANDISER" },
});
await prisma.user.create({
  data: { orgId: org.id, name: "Limit Design", email: `limitd${stamp}@test.co`, password: hash, role: "DESIGNER" },
});
for (let i = 1; i <= 25; i++) {
  const n = String(i).padStart(3, "0");
  await prisma.style.create({
    data: {
      orgId: org.id, styleNumber: `LIM-${n}`, name: `Limit Style ${n}`,
      brand: "ATELIER NOIR", season: "SS26", category: "Dresses", status: "CONCEPT",
    },
  });
}
console.log(`seeded limit org ${org.slug}: 25 styles, 3 users (STARTER limits reached)`);
await prisma.$disconnect();
