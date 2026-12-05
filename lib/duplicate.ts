import { prisma } from "./prisma";
import { buildSku } from "./sku";
import { logActivity } from "./activity";

/**
 * Deep-copy a style ("duplicate" / create-from-template): copies the style
 * master, BOM lines, colors, sizes, regenerated SKUs and the tech pack
 * (with measurements). Samples, POs and history are not copied.
 * Returns the new style, or null when the source does not exist.
 */
export interface DuplicateOpts {
  /** Target season for the copy (season carryover). Defaults to the source season. */
  season?: string;
  /**
   * Style number for the copy. Defaults to "<number>-COPY" (then -COPY2…).
   * When given, collisions get a "-C1", "-C2"… suffix until unique in the org
   * (styleNumber is unique per org, across all seasons).
   */
  styleNumber?: string;
  /** Name for the copy. Defaults to "<name> (copy)". */
  name?: string;
  /** Activity-log detail override. */
  activityDetail?: string;
}

export async function duplicateStyle(srcId: number, userId: number, orgId?: number, opts: DuplicateOpts = {}) {
  const src = await prisma.style.findFirst({
    where: { id: srcId, ...(orgId ? { orgId } : {}) },
    include: {
      bomLines: true,
      colors: true,
      sizes: true,
      techPack: { include: { measurements: true } },
    },
  });
  if (!src) return null;

  let candidate: string;
  if (opts.styleNumber) {
    candidate = opts.styleNumber;
    let n = 1;
    while (await prisma.style.findFirst({ where: { orgId: src.orgId, styleNumber: candidate } })) {
      candidate = `${opts.styleNumber}-C${n}`;
      n++;
    }
  } else {
    candidate = `${src.styleNumber}-COPY`;
    let n = 2;
    while (await prisma.style.findFirst({ where: { orgId: src.orgId, styleNumber: candidate } })) {
      candidate = `${src.styleNumber}-COPY${n}`;
      n++;
    }
  }

  const copy = await prisma.style.create({
    data: {
      orgId: src.orgId,
      styleNumber: candidate,
      name: opts.name ?? `${src.name} (copy)`,
      brand: src.brand,
      season: opts.season ?? src.season,
      category: src.category,
      status: "CONCEPT",
      description: src.description,
      targetPrice: src.targetPrice,
      laborCost: src.laborCost,
      overheadCost: src.overheadCost,
      targetDate: src.targetDate,
      bomVersion: 1,
    },
  });

  for (const l of src.bomLines) {
    await prisma.bomLine.create({
      data: {
        styleId: copy.id, materialId: l.materialId, placement: l.placement,
        colorScope: l.colorScope, sizeScope: l.sizeScope, wastePct: l.wastePct,
        quantity: l.quantity, unit: l.unit, unitPrice: l.unitPrice, notes: l.notes,
      },
    });
  }

  const sizeIdMap = new Map<number, number>();
  for (const s of src.sizes) {
    const ns = await prisma.styleSize.create({ data: { styleId: copy.id, label: s.label, sortOrder: s.sortOrder } });
    sizeIdMap.set(s.id, ns.id);
  }
  for (const c of src.colors) {
    const nc = await prisma.styleColor.create({ data: { styleId: copy.id, name: c.name, code: c.code, hex: c.hex } });
    for (const [oldSizeId, newSizeId] of sizeIdMap) {
      const oldSize = src.sizes.find((s) => s.id === oldSizeId);
      if (!oldSize) continue;
      await prisma.variant.create({
        data: {
          styleId: copy.id, colorId: nc.id, sizeId: newSizeId,
          sku: buildSku(candidate, c.code, oldSize.label),
        },
      });
    }
  }

  if (src.techPack) {
    const tp = await prisma.techPack.create({
      data: {
        styleId: copy.id, version: 1,
        construction: src.techPack.construction,
        careInstructions: src.techPack.careInstructions,
      },
    });
    for (const m of src.techPack.measurements) {
      await prisma.measurement.create({
        data: { techPackId: tp.id, point: m.point, sizeS: m.sizeS, sizeM: m.sizeM, sizeL: m.sizeL, tolerance: m.tolerance },
      });
    }
  } else {
    await prisma.techPack.create({ data: { styleId: copy.id } });
  }

  await logActivity(copy.id, userId, "STYLE_CREATED", opts.activityDetail ?? `Duplicated from ${src.styleNumber} (template copy)`);
  return copy;
}
