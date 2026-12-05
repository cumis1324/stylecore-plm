"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { assertPermission } from "@/lib/permissions";
import { logActivity } from "@/lib/activity";
import { parseCsv } from "@/lib/csv";

/**
 * Import materials from a CSV file.
 * Expected header: code,name,type,composition,color,unit,unitPrice,supplierId
 * (supplierId optional). Returns a validation report via redirect query params.
 */
export async function importMaterialsAction(formData: FormData) {
  const user = await requireUser();
  await assertPermission(user, "MATERIALS", "EDIT");
  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0) {
    redirect("/materials?importError=No+file+selected");
  }
  const text = await file.text();
  const rows = parseCsv(text);
  if (rows.length < 2) redirect("/materials?importError=CSV+has+no+data+rows");
  const header = rows[0].map((h) => h.trim().toLowerCase());
  const idx = (name: string) => header.indexOf(name);
  const ci = { code: idx("code"), name: idx("name"), type: idx("type"), composition: idx("composition"), color: idx("color"), unit: idx("unit"), unitPrice: idx("unitprice"), supplierId: idx("supplierid") };
  if (ci.code < 0 || ci.name < 0) {
    redirect("/materials?importError=CSV+must+have+code+and+name+columns");
  }
  let created = 0;
  let skipped = 0;
  const errors: string[] = [];
  for (let r = 1; r < rows.length; r++) {
    const row = rows[r];
    const get = (i: number) => (i >= 0 ? String(row[i] ?? "").trim() : "");
    const code = get(ci.code);
    const name = get(ci.name);
    const price = parseFloat(get(ci.unitPrice) || "0");
    if (!code || !name) { skipped++; errors.push(`Row ${r + 1}: missing code or name`); continue; }
    if (Number.isNaN(price) || price < 0) { skipped++; errors.push(`Row ${r + 1}: invalid unitPrice`); continue; }
    const supplierId = ci.supplierId >= 0 && get(ci.supplierId) ? Number(get(ci.supplierId)) : null;
    if (supplierId !== null && !Number.isFinite(supplierId)) { skipped++; errors.push(`Row ${r + 1}: invalid supplierId`); continue; }
    try {
      await prisma.material.upsert({
        where: { orgId_code: { orgId: user.orgId, code } },
        create: {
          orgId: user.orgId,
          code, name,
          type: get(ci.type) || "Fabric",
          composition: get(ci.composition),
          color: get(ci.color),
          unit: get(ci.unit) || "m",
          unitPrice: price,
          supplierId,
        },
        update: { name, unitPrice: price },
      });
      created++;
    } catch {
      skipped++;
      errors.push(`Row ${r + 1}: could not save (${code})`);
    }
  }
  await logActivity(null, user.id, "MATERIALS_IMPORTED", `CSV import: ${created} saved, ${skipped} skipped`);
  revalidatePath("/materials");
  const msg = encodeURIComponent(`Import complete: ${created} material(s) saved, ${skipped} skipped.${errors.length ? " " + errors.slice(0, 3).join(" · ") : ""}`);
  redirect(`/materials?importReport=${msg}`);
}
