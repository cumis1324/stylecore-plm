"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { assertPermission } from "@/lib/permissions";
import { logActivity } from "@/lib/activity";

export async function createBoardAction(formData: FormData) {
  const user = await requireUser();
  await assertPermission(user, "BOARDS", "EDIT");
  const board = await prisma.board.create({
    data: {
      orgId: user.orgId,
      name: String(formData.get("name") || "Untitled board").trim(),
      season: String(formData.get("season") || ""),
      brand: String(formData.get("brand") || ""),
    },
  });
  revalidatePath("/boards");
  redirect(`/boards/${board.id}`);
}

export async function deleteBoardAction(formData: FormData) {
  const user = await requireUser();
  await assertPermission(user, "BOARDS", "EDIT");
  const id = Number(formData.get("id"));
  const existing = await prisma.board.findFirst({ where: { id, orgId: user.orgId } });
  if (!existing) throw new Error("Board not found");
  await prisma.board.delete({ where: { id } });
  revalidatePath("/boards");
  redirect("/boards");
}

export async function addStyleToBoardAction(formData: FormData) {
  const user = await requireUser();
  await assertPermission(user, "BOARDS", "EDIT");
  const boardId = Number(formData.get("boardId"));
  const styleId = Number(formData.get("styleId"));
  const board = await prisma.board.findFirst({ where: { id: boardId, orgId: user.orgId } });
  if (!board) return;
  const style = await prisma.style.findFirst({ where: { id: styleId, orgId: user.orgId } });
  if (!style) return;
  const siblings = await prisma.boardItem.findMany({
    where: { boardId },
    include: { style: true },
  });
  const inColumn = siblings.filter((i) => i.style.status === style.status);
  const position = inColumn.length ? Math.max(...inColumn.map((i) => i.position)) + 1 : 0;
  await prisma.boardItem.upsert({
    where: { boardId_styleId: { boardId, styleId } },
    create: { boardId, styleId, position },
    update: {},
  });
  revalidatePath(`/boards/${boardId}`);
}

export async function removeStyleFromBoardAction(formData: FormData) {
  const user = await requireUser();
  await assertPermission(user, "BOARDS", "EDIT");
  const board = await prisma.board.findFirst({ where: { id: Number(formData.get("boardId")), orgId: user.orgId } });
  if (!board) return;
  const boardId = Number(formData.get("boardId"));
  const styleId = Number(formData.get("styleId"));
  await prisma.boardItem.deleteMany({ where: { boardId, styleId } });
  revalidatePath(`/boards/${boardId}`);
}

/**
 * Move a card on a visual board: updates the style's lifecycle status and the
 * card order inside the target column. Called by the drag-and-drop client.
 */
export async function moveBoardStyleAction(
  boardId: number,
  styleId: number,
  newStatus: string,
  beforeStyleId: number | null
): Promise<{ ok: boolean }> {
  const user = await requireUser();
  await assertPermission(user, "BOARDS", "EDIT");
  const board = await prisma.board.findFirst({ where: { id: boardId, orgId: user.orgId } });
  if (!board) return { ok: false };
  const style = await prisma.style.findFirst({ where: { id: styleId, orgId: user.orgId } });
  if (!style) return { ok: false };
  const oldStatus = style.status;

  if (oldStatus !== newStatus) {
    await prisma.style.update({ where: { id: styleId }, data: { status: newStatus } });
    await logActivity(styleId, user.id, "STATUS_CHANGED", `Status changed ${oldStatus} → ${newStatus} (visual board)`);
  }

  // Reorder the target column: take items whose style now has newStatus,
  // insert the moved card before beforeStyleId (or at the end), rewrite positions.
  const items = await prisma.boardItem.findMany({
    where: { boardId },
    include: { style: true },
    orderBy: { position: "asc" },
  });
  const column = items.filter((i) => (i.styleId === styleId ? newStatus : i.style.status) === newStatus && i.styleId !== styleId);
  const moved = items.find((i) => i.styleId === styleId);
  if (!moved) return { ok: false };
  let insertAt = column.length;
  if (beforeStyleId) {
    const idx = column.findIndex((i) => i.styleId === beforeStyleId);
    if (idx >= 0) insertAt = idx;
  }
  column.splice(insertAt, 0, moved);
  for (let i = 0; i < column.length; i++) {
    if (column[i].position !== i) {
      await prisma.boardItem.update({ where: { id: column[i].id }, data: { position: i } });
    }
  }
  revalidatePath(`/boards/${boardId}`);
  revalidatePath("/styles");
  return { ok: true };
}
