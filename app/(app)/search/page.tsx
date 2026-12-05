import type { Metadata } from "next";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { fmtDate, money } from "@/lib/constants";
import { Card, PageHeader, StatusBadge } from "@/components/ui";
import { getCurrentUser } from "@/lib/auth";
import { hasPermission } from "@/lib/permissions";
import { redirect } from "next/navigation";

export const metadata: Metadata = { title: "Search" };
export const dynamic = "force-dynamic";

const LIMIT = 8;

function Group({ title, children, empty }: { title: string; children: React.ReactNode; empty: boolean }) {
  return (
    <Card className="mb-6">
      <h2 className="border-b border-slate-100 px-5 py-4 text-sm font-semibold text-slate-900">{title}</h2>
      <div className="divide-y divide-slate-100">
        {children}
        {empty && <p className="px-5 py-4 text-sm text-slate-500">No matches.</p>}
      </div>
    </Card>
  );
}

function Row({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link href={href} className="flex flex-wrap items-center justify-between gap-2 px-5 py-3 hover:bg-slate-50">
      <span className="text-sm">{children}</span>
    </Link>
  );
}

export default async function SearchPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (user.role === "SUPPLIER") redirect("/portal");
  const { q = "" } = await searchParams;
  const query = q.trim();

  if (!query) {
    return (
      <div>
        <PageHeader title="Search" subtitle="Search across styles, materials, suppliers, samples and purchase orders in your organization." />
        <Card className="p-8 text-center text-sm text-slate-500">
          Type a style number, material code, supplier name or PO number in the search box in the sidebar to get started.
        </Card>
      </div>
    );
  }

  const contains = { contains: query, mode: "insensitive" as const };
  const [canStyles, canMaterials, canSuppliers, canSamples, canOrders] = await Promise.all([
    hasPermission(user, "STYLES", "VIEW"),
    hasPermission(user, "MATERIALS", "VIEW"),
    hasPermission(user, "SUPPLIERS", "VIEW"),
    hasPermission(user, "SAMPLES", "VIEW"),
    hasPermission(user, "ORDERS", "VIEW"),
  ]);

  const [styles, materials, suppliers, samples, pos] = await Promise.all([
    canStyles
      ? prisma.style.findMany({
          where: { orgId: user.orgId, OR: [{ styleNumber: contains }, { name: contains }, { brand: contains }] },
          orderBy: { styleNumber: "asc" },
          take: LIMIT,
        })
      : [],
    canMaterials
      ? prisma.material.findMany({
          where: { orgId: user.orgId, OR: [{ code: contains }, { name: contains }] },
          orderBy: { code: "asc" },
          take: LIMIT,
        })
      : [],
    canSuppliers
      ? prisma.supplier.findMany({
          where: { orgId: user.orgId, name: contains },
          orderBy: { name: "asc" },
          take: LIMIT,
        })
      : [],
    canSamples
      ? prisma.sample.findMany({
          where: {
            style: { orgId: user.orgId },
            OR: [{ type: contains }, { status: contains }, { style: { styleNumber: contains } }],
          },
          include: { style: true },
          orderBy: { createdAt: "desc" },
          take: LIMIT,
        })
      : [],
    canOrders
      ? prisma.purchaseOrder.findMany({
          where: { orgId: user.orgId, OR: [{ poNumber: contains }, { style: { styleNumber: contains } }] },
          include: { style: true, supplier: true },
          orderBy: { createdAt: "desc" },
          take: LIMIT,
        })
      : [],
  ]);

  const total = styles.length + materials.length + suppliers.length + samples.length + pos.length;

  return (
    <div>
      <PageHeader title={`Search: “${query}”`} subtitle={`${total} result(s) in your organization (up to ${LIMIT} per group).`} />

      {canStyles && (
        <Group title={`Styles (${styles.length})`} empty={styles.length === 0}>
          {styles.map((s) => (
            <Row key={s.id} href={`/styles/${s.id}`}>
              <span className="font-medium text-indigo-600">{s.styleNumber}</span>{" "}
              <span className="text-slate-800">{s.name}</span>{" "}
              <span className="text-slate-400">· {s.brand} · {s.season}</span>{" "}
              <StatusBadge status={s.status} />
            </Row>
          ))}
        </Group>
      )}

      {canMaterials && (
        <Group title={`Materials (${materials.length})`} empty={materials.length === 0}>
          {materials.map((m) => (
            <Row key={m.id} href="/materials">
              <span className="font-mono text-xs text-indigo-600">{m.code}</span>{" "}
              <span className="text-slate-800">{m.name}</span>{" "}
              <span className="text-slate-400">· {m.type} · {money(m.unitPrice)}/{m.unit}</span>
            </Row>
          ))}
        </Group>
      )}

      {canSuppliers && (
        <Group title={`Suppliers (${suppliers.length})`} empty={suppliers.length === 0}>
          {suppliers.map((s) => (
            <Row key={s.id} href={`/suppliers/${s.id}`}>
              <span className="font-medium text-indigo-600">{s.name}</span>{" "}
              <span className="text-slate-400">· {s.country} · rating {s.rating.toFixed(1)}</span>
            </Row>
          ))}
        </Group>
      )}

      {canSamples && (
        <Group title={`Samples (${samples.length})`} empty={samples.length === 0}>
          {samples.map((s) => (
            <Row key={s.id} href="/samples">
              <span className="font-medium text-indigo-600">{s.style.styleNumber}</span>{" "}
              <span className="text-slate-800">{s.type} sample</span>{" "}
              <span className="text-slate-400">· size {s.size} · due {fmtDate(s.dueDate)}</span>{" "}
              <StatusBadge status={s.status} />
            </Row>
          ))}
        </Group>
      )}

      {canOrders && (
        <Group title={`Purchase orders (${pos.length})`} empty={pos.length === 0}>
          {pos.map((p) => (
            <Row key={p.id} href="/orders">
              <span className="font-mono text-xs text-indigo-600">{p.poNumber}</span>{" "}
              <span className="text-slate-800">{p.style.styleNumber} — {p.style.name}</span>{" "}
              <span className="text-slate-400">· {p.supplier.name} · {p.quantity.toLocaleString()} pcs</span>{" "}
              <StatusBadge status={p.status} />
            </Row>
          ))}
        </Group>
      )}
    </div>
  );
}
