import type { Prisma } from "@/generated/prisma/client";
import type { AuditAction } from "@/generated/prisma/enums";
import { db } from "@/server/db";

export type AuditActor = { id: string; email: string; name: string };

export type AuditEntry = {
  action: AuditAction;
  entityType: "MenuCategory" | "MenuItem" | "MediaAsset" | "Branch" | "SiteSetting" | "Post" | "User" | "Order";
  entityId?: string | null;
  summary: string;
  changes?: Prisma.InputJsonValue;
};

const SUMMARY_MAX = 500;

/**
 * Ghi một dòng nhật ký. Truyền `tx` để ghi trong CÙNG transaction với thao tác chính
 * (thao tác thành công thì chắc chắn có nhật ký, và ngược lại).
 */
export async function recordAudit(
  actor: AuditActor,
  entry: AuditEntry,
  tx: Prisma.TransactionClient = db,
): Promise<void> {
  await tx.auditLog.create({
    data: {
      userId: actor.id,
      userEmail: actor.email,
      userName: actor.name,
      action: entry.action,
      entityType: entry.entityType,
      entityId: entry.entityId ?? null,
      summary: entry.summary.length > SUMMARY_MAX ? `${entry.summary.slice(0, SUMMARY_MAX - 1)}…` : entry.summary,
      changes: entry.changes,
    },
  });
}
