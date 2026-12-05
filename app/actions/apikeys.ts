"use server";

import { randomBytes } from "crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { hashApiKey } from "@/lib/apiv1";
import { logActivity } from "@/lib/activity";
import { WEBHOOK_EVENTS } from "@/lib/webhook-events";

const BASE = "/settings/api";

async function requireAdmin() {
  const user = await requireUser();
  if (user.role !== "ADMIN") throw new Error("FORBIDDEN: admin only");
  return user;
}

export interface CreateKeyState {
  plaintext?: string;
  error?: string;
}

/**
 * Create a per-organization API key. The plaintext is returned exactly
 * once (for the show-once panel); only its SHA-256 hash is stored.
 * Used with useActionState so the secret never lands in a URL.
 */
export async function createApiKeyAction(_prev: CreateKeyState, formData: FormData): Promise<CreateKeyState> {
  const admin = await requireAdmin();
  const name = String(formData.get("name") || "").trim();
  if (!name) return { error: "Give the key a name so you can recognize it later." };
  const plaintext = `sk_live_${randomBytes(24).toString("hex")}`;
  await prisma.apiKey.create({
    data: {
      orgId: admin.orgId,
      name,
      keyHash: hashApiKey(plaintext),
      keyPrefix: plaintext.slice(0, 16),
      createdById: admin.id,
    },
  });
  await logActivity(null, admin.id, "API_KEY_CREATED", `API key "${name}" created`, {
    orgId: admin.orgId, entityType: "API_KEY",
  });
  revalidatePath(BASE);
  return { plaintext };
}

export async function revokeApiKeyAction(formData: FormData) {
  const admin = await requireAdmin();
  const id = Number(formData.get("id"));
  const key = await prisma.apiKey.findFirst({ where: { id, orgId: admin.orgId } });
  if (key && !key.revokedAt) {
    await prisma.apiKey.update({ where: { id }, data: { revokedAt: new Date() } });
    await logActivity(null, admin.id, "API_KEY_REVOKED", `API key "${key.name}" revoked`, {
      orgId: admin.orgId, entityType: "API_KEY", entityId: id,
    });
  }
  revalidatePath(BASE);
  redirect(BASE);
}

export interface CreateWebhookState {
  secret?: string;
  error?: string;
}

/** Create a webhook subscription. The signing secret is returned exactly once. */
export async function createWebhookAction(_prev: CreateWebhookState, formData: FormData): Promise<CreateWebhookState> {
  const admin = await requireAdmin();
  const url = String(formData.get("url") || "").trim();
  const events = formData.getAll("events").map(String).filter((e) => (WEBHOOK_EVENTS as readonly string[]).includes(e));
  if (!/^https?:\/\/.+/i.test(url)) return { error: "Enter a valid http(s) receiver URL." };
  if (events.length === 0) return { error: "Select at least one event." };
  const secret = `whsec_${randomBytes(24).toString("hex")}`;
  await prisma.webhook.create({
    data: { orgId: admin.orgId, url, events: events.join(","), secret, active: true },
  });
  await logActivity(null, admin.id, "WEBHOOK_CREATED", `Webhook ${url} subscribed to ${events.join(", ")}`, {
    orgId: admin.orgId, entityType: "WEBHOOK",
  });
  revalidatePath(BASE);
  return { secret };
}

export async function toggleWebhookAction(formData: FormData) {
  const admin = await requireAdmin();
  const id = Number(formData.get("id"));
  const hook = await prisma.webhook.findFirst({ where: { id, orgId: admin.orgId } });
  if (hook) {
    await prisma.webhook.update({ where: { id }, data: { active: !hook.active } });
  }
  revalidatePath(BASE);
  redirect(BASE);
}

export async function deleteWebhookAction(formData: FormData) {
  const admin = await requireAdmin();
  const id = Number(formData.get("id"));
  const hook = await prisma.webhook.findFirst({ where: { id, orgId: admin.orgId } });
  if (hook) {
    await prisma.webhook.delete({ where: { id } });
    await logActivity(null, admin.id, "WEBHOOK_DELETED", `Webhook ${hook.url} deleted`, {
      orgId: admin.orgId, entityType: "WEBHOOK", entityId: id,
    });
  }
  revalidatePath(BASE);
  redirect(BASE);
}
