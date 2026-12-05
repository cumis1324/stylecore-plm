import { prisma } from "./prisma";

/**
 * Organization backup / restore (V4).
 *
 * Export: every tenant-owned entity of one organization serialized to a
 * single JSON document (users, credentials and sessions are NOT part of
 * the backup — user accounts are managed separately).
 *
 * Restore: wipes the organization's tenant data and recreates it from a
 * backup document, remapping all foreign keys to the newly created rows.
 * Runs inside one interactive transaction so a failed restore rolls back.
 */

export const BACKUP_VERSION = 1;

const DATE_KEY = /(At|Date)$/;

function reviveDates<T extends Record<string, unknown>>(row: T): T {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(row)) {
    out[k] = typeof v === "string" && DATE_KEY.test(k) && !Number.isNaN(Date.parse(v)) ? new Date(v) : v;
  }
  return out as T;
}

export async function exportOrgData(orgId: number) {
  const org = await prisma.organization.findUnique({ where: { id: orgId } });
  if (!org) throw new Error("Organization not found");
  const where = { orgId };
  const orgStyleIds = (await prisma.style.findMany({ where, select: { id: true } })).map((s) => s.id);
  const data = {
    suppliers: await prisma.supplier.findMany({ where }),
    materials: await prisma.material.findMany({ where }),
    styles: await prisma.style.findMany({ where }),
    styleColors: await prisma.styleColor.findMany({ where: { style: where } }),
    styleSizes: await prisma.styleSize.findMany({ where: { style: where } }),
    variants: await prisma.variant.findMany({ where: { style: where } }),
    bomLines: await prisma.bomLine.findMany({ where: { style: where } }),
    techPacks: await prisma.techPack.findMany({ where: { style: where } }),
    measurements: await prisma.measurement.findMany({ where: { techPack: { style: where } } }),
    samples: await prisma.sample.findMany({ where: { style: where } }),
    milestones: await prisma.milestone.findMany({ where: { style: where } }),
    comments: await prisma.comment.findMany({ where: { style: where } }),
    costScenarios: await prisma.costScenario.findMany({ where: { style: where } }),
    rfqs: await prisma.rfq.findMany({ where }),
    rfqQuotes: await prisma.rfqQuote.findMany({ where: { rfq: where } }),
    qualityItems: await prisma.qualityItem.findMany({ where }),
    purchaseOrders: await prisma.purchaseOrder.findMany({ where }),
    wipUpdates: await prisma.wipUpdate.findMany({ where: { po: where } }),
    materialOrders: await prisma.materialOrder.findMany({ where }),
    linePlans: await prisma.linePlan.findMany({ where }),
    boards: await prisma.board.findMany({ where }),
    boardItems: await prisma.boardItem.findMany({ where: { board: where } }),
    packagingItems: await prisma.packagingItem.findMany({ where: { style: where } }),
    packagingProofs: await prisma.packagingProof.findMany({ where: { item: { style: where } } }),
    approvals: await prisma.approval.findMany({ where }),
    versionHistory: await prisma.versionHistory.findMany({ where: { styleId: { in: orgStyleIds } } }),
    attachments: await prisma.attachment.findMany({ where }),
    workflowTemplates: await prisma.workflowTemplate.findMany({ where }),
    currencyRates: await prisma.currencyRate.findMany({ where }),
  };
  return {
    app: "stylecore-plm",
    version: BACKUP_VERSION,
    exportedAt: new Date().toISOString(),
    org: { name: org.name, slug: org.slug },
    data,
  };
}

type Rows = Record<string, Record<string, unknown>[]>;

export async function importOrgData(orgId: number, adminId: number, payload: { data?: Rows }) {
  const data = payload?.data;
  if (!data || typeof data !== "object") throw new Error("Invalid backup file: missing data section");
  const rows = (key: string): Record<string, unknown>[] => (Array.isArray(data[key]) ? data[key] : []);

  return prisma.$transaction(
    async (tx) => {
      // Supplier-portal users link to suppliers by id; capture those links
      // before the wipe so they can be remapped to the recreated suppliers.
      const linkedUsers = await tx.user.findMany({
        where: { orgId, supplierId: { not: null } },
        select: { id: true, supplierId: true },
      });
      const orgStyleIds = (await tx.style.findMany({ where: { orgId }, select: { id: true } })).map((s) => s.id);
      const styleScope = { styleId: { in: orgStyleIds } };
      // --- wipe current tenant data (children first) ---
      await tx.attachment.deleteMany({ where: { orgId } });
      await tx.boardItem.deleteMany({ where: { board: { orgId } } });
      await tx.board.deleteMany({ where: { orgId } });
      await tx.packagingProof.deleteMany({ where: { item: styleScope } });
      await tx.packagingItem.deleteMany({ where: styleScope });
      await tx.materialOrder.deleteMany({ where: { orgId } });
      await tx.wipUpdate.deleteMany({ where: { po: { orgId } } });
      await tx.purchaseOrder.deleteMany({ where: { orgId } });
      await tx.qualityItem.deleteMany({ where: { orgId } });
      await tx.rfqQuote.deleteMany({ where: { rfq: { orgId } } });
      await tx.rfq.deleteMany({ where: { orgId } });
      await tx.costScenario.deleteMany({ where: styleScope });
      await tx.approval.deleteMany({ where: { orgId } });
      await tx.versionHistory.deleteMany({ where: styleScope });
      await tx.comment.deleteMany({ where: styleScope });
      await tx.measurement.deleteMany({ where: { techPack: styleScope } });
      await tx.techPack.deleteMany({ where: styleScope });
      await tx.milestone.deleteMany({ where: styleScope });
      await tx.sample.deleteMany({ where: styleScope });
      await tx.variant.deleteMany({ where: styleScope });
      await tx.styleColor.deleteMany({ where: styleScope });
      await tx.styleSize.deleteMany({ where: styleScope });
      await tx.bomLine.deleteMany({ where: styleScope });
      await tx.style.deleteMany({ where: { orgId } });
      await tx.material.deleteMany({ where: { orgId } });
      await tx.supplier.deleteMany({ where: { orgId } });
      await tx.linePlan.deleteMany({ where: { orgId } });

      // --- recreate with id remapping ---
      const map = new Map<string, Map<number, number>>();
      const remap = (model: string, oldId: unknown): number | null => {
        if (oldId === null || oldId === undefined) return null;
        return map.get(model)?.get(Number(oldId)) ?? null;
      };
      const register = (model: string, oldId: number, newId: number) => {
        if (!map.has(model)) map.set(model, new Map());
        map.get(model)!.set(oldId, newId);
      };
      const userOrAdmin = async (oldId: unknown): Promise<number> => {
        if (oldId) {
          const u = await tx.user.findFirst({ where: { id: Number(oldId), orgId }, select: { id: true } });
          if (u) return u.id;
        }
        return adminId;
      };
      const userOrNull = async (oldId: unknown): Promise<number | null> => {
        if (!oldId) return null;
        const u = await tx.user.findFirst({ where: { id: Number(oldId), orgId }, select: { id: true } });
        return u?.id ?? null;
      };

      for (const r of rows("suppliers")) {
        const { id, orgId: _o, ...rest } = reviveDates(r);
        const created = await tx.supplier.create({ data: { ...(rest as object), orgId } as never });
        register("supplier", Number(id), created.id);
      }
      for (const r of rows("materials")) {
        const { id, orgId: _o, supplierId, ...rest } = reviveDates(r);
        const created = await tx.material.create({
          data: { ...(rest as object), orgId, supplierId: remap("supplier", supplierId) } as never,
        });
        register("material", Number(id), created.id);
      }
      for (const r of rows("styles")) {
        const { id, orgId: _o, ...rest } = reviveDates(r);
        const created = await tx.style.create({ data: { ...(rest as object), orgId } as never });
        register("style", Number(id), created.id);
      }
      for (const r of rows("styleColors")) {
        const { id, styleId, ...rest } = reviveDates(r);
        const created = await tx.styleColor.create({ data: { ...(rest as object), styleId: remap("style", styleId)! } as never });
        register("styleColor", Number(id), created.id);
      }
      for (const r of rows("styleSizes")) {
        const { id, styleId, ...rest } = reviveDates(r);
        const created = await tx.styleSize.create({ data: { ...(rest as object), styleId: remap("style", styleId)! } as never });
        register("styleSize", Number(id), created.id);
      }
      for (const r of rows("variants")) {
        const { id: _id, styleId, colorId, sizeId, ...rest } = reviveDates(r);
        await tx.variant.create({
          data: { ...(rest as object), styleId: remap("style", styleId)!, colorId: remap("styleColor", colorId)!, sizeId: remap("styleSize", sizeId)! } as never,
        });
      }
      for (const r of rows("bomLines")) {
        const { id: _id, styleId, materialId, ...rest } = reviveDates(r);
        await tx.bomLine.create({ data: { ...(rest as object), styleId: remap("style", styleId)!, materialId: remap("material", materialId)! } as never });
      }
      for (const r of rows("techPacks")) {
        const { id, styleId, ...rest } = reviveDates(r);
        const created = await tx.techPack.create({ data: { ...(rest as object), styleId: remap("style", styleId)! } as never });
        register("techPack", Number(id), created.id);
      }
      for (const r of rows("measurements")) {
        const { id: _id, techPackId, ...rest } = reviveDates(r);
        await tx.measurement.create({ data: { ...(rest as object), techPackId: remap("techPack", techPackId)! } as never });
      }
      for (const r of rows("samples")) {
        const { id: _id, styleId, supplierId, ...rest } = reviveDates(r);
        await tx.sample.create({ data: { ...(rest as object), styleId: remap("style", styleId)!, supplierId: remap("supplier", supplierId) } as never });
      }
      for (const r of rows("milestones")) {
        const { id: _id, styleId, ...rest } = reviveDates(r);
        await tx.milestone.create({ data: { ...(rest as object), styleId: remap("style", styleId)! } as never });
      }
      for (const r of rows("comments")) {
        const { id: _id, styleId, userId, ...rest } = reviveDates(r);
        await tx.comment.create({ data: { ...(rest as object), styleId: remap("style", styleId)!, userId: await userOrAdmin(userId) } as never });
      }
      for (const r of rows("costScenarios")) {
        const { id: _id, styleId, supplierId, ...rest } = reviveDates(r);
        await tx.costScenario.create({ data: { ...(rest as object), styleId: remap("style", styleId)!, supplierId: remap("supplier", supplierId) } as never });
      }
      for (const r of rows("rfqs")) {
        const { id, orgId: _o, styleId, ...rest } = reviveDates(r);
        const created = await tx.rfq.create({ data: { ...(rest as object), orgId, styleId: remap("style", styleId)! } as never });
        register("rfq", Number(id), created.id);
      }
      for (const r of rows("rfqQuotes")) {
        const { id: _id, rfqId, supplierId, ...rest } = reviveDates(r);
        await tx.rfqQuote.create({ data: { ...(rest as object), rfqId: remap("rfq", rfqId)!, supplierId: remap("supplier", supplierId)! } as never });
      }
      for (const r of rows("qualityItems")) {
        const { id: _id, orgId: _o, styleId, supplierId, ...rest } = reviveDates(r);
        await tx.qualityItem.create({ data: { ...(rest as object), orgId, styleId: remap("style", styleId), supplierId: remap("supplier", supplierId) } as never });
      }
      for (const r of rows("purchaseOrders")) {
        const { id, orgId: _o, styleId, supplierId, ...rest } = reviveDates(r);
        const created = await tx.purchaseOrder.create({
          data: { ...(rest as object), orgId, styleId: remap("style", styleId)!, supplierId: remap("supplier", supplierId)! } as never,
        });
        register("purchaseOrder", Number(id), created.id);
      }
      for (const r of rows("wipUpdates")) {
        const { id: _id, poId, ...rest } = reviveDates(r);
        await tx.wipUpdate.create({ data: { ...(rest as object), poId: remap("purchaseOrder", poId)! } as never });
      }
      for (const r of rows("materialOrders")) {
        const { id: _id, orgId: _o, materialId, supplierId, ...rest } = reviveDates(r);
        await tx.materialOrder.create({
          data: { ...(rest as object), orgId, materialId: remap("material", materialId)!, supplierId: remap("supplier", supplierId)! } as never,
        });
      }
      for (const r of rows("linePlans")) {
        const { id: _id, orgId: _o, ...rest } = reviveDates(r);
        await tx.linePlan.create({ data: { ...(rest as object), orgId } as never });
      }
      for (const r of rows("boards")) {
        const { id, orgId: _o, ...rest } = reviveDates(r);
        const created = await tx.board.create({ data: { ...(rest as object), orgId } as never });
        register("board", Number(id), created.id);
      }
      for (const r of rows("boardItems")) {
        const { id: _id, boardId, styleId, ...rest } = reviveDates(r);
        await tx.boardItem.create({ data: { ...(rest as object), boardId: remap("board", boardId)!, styleId: remap("style", styleId)! } as never });
      }
      for (const r of rows("packagingItems")) {
        const { id, styleId, ...rest } = reviveDates(r);
        const created = await tx.packagingItem.create({ data: { ...(rest as object), styleId: remap("style", styleId)! } as never });
        register("packagingItem", Number(id), created.id);
      }
      for (const r of rows("packagingProofs")) {
        const { id: _id, itemId, createdById, ...rest } = reviveDates(r);
        await tx.packagingProof.create({
          data: { ...(rest as object), itemId: remap("packagingItem", itemId)!, createdById: await userOrNull(createdById) } as never,
        });
      }
      for (const r of rows("approvals")) {
        const { id: _id, orgId: _o, styleId, requestedById, decidedById, ...rest } = reviveDates(r);
        await tx.approval.create({
          data: {
            ...(rest as object), orgId,
            styleId: remap("style", styleId),
            requestedById: await userOrNull(requestedById),
            decidedById: await userOrNull(decidedById),
          } as never,
        });
      }
      for (const r of rows("versionHistory")) {
        const { id: _id, styleId, userId, ...rest } = reviveDates(r);
        await tx.versionHistory.create({
          data: { ...(rest as object), styleId: remap("style", styleId), userId: await userOrNull(userId) } as never,
        });
      }
      for (const r of rows("attachments")) {
        const { id: _id, orgId: _o, entityId, uploadedById, ...rest } = reviveDates(r);
        // Attachment rows reference styles/samples by id — remap style ids when applicable.
        const entityType = String((rest as { entityType?: string }).entityType || "");
        await tx.attachment.create({
          data: {
            ...(rest as object), orgId,
            entityId: entityType === "STYLE" ? (remap("style", entityId) ?? Number(entityId)) : Number(entityId),
            uploadedById: await userOrNull(uploadedById),
          } as never,
        });
      }
      for (const r of rows("workflowTemplates")) {
        const { id: _id, orgId: _o, entityType, ...rest } = reviveDates(r);
        await tx.workflowTemplate.upsert({
          where: { orgId_entityType: { orgId, entityType: String(entityType) } },
          create: { ...(rest as object), orgId, entityType: String(entityType) } as never,
          update: { ...(rest as object) } as never,
        });
      }
      for (const r of rows("currencyRates")) {
        const { id: _id, orgId: _o, code, ...rest } = reviveDates(r);
        await tx.currencyRate.upsert({
          where: { orgId_code: { orgId, code: String(code) } },
          create: { ...(rest as object), orgId, code: String(code) } as never,
          update: { ...(rest as object) } as never,
        });
      }

      // Re-link supplier-portal users to the recreated supplier records.
      for (const u of linkedUsers) {
        const newSupplierId = remap("supplier", u.supplierId);
        await tx.user.update({ where: { id: u.id }, data: { supplierId: newSupplierId } });
      }

      const counts = {
        styles: await tx.style.count({ where: { orgId } }),
        materials: await tx.material.count({ where: { orgId } }),
        suppliers: await tx.supplier.count({ where: { orgId } }),
      };
      return counts;
    },
    { timeout: 120_000, maxWait: 15_000 }
  );
}
