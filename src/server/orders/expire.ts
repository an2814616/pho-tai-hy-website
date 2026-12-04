import { recordAudit, SYSTEM_ACTOR } from "@/server/audit/log";
import { db } from "@/server/db";

/** Số phút quán phải nhận đơn trước khi đơn tự huỷ (0 = tắt). Chưa có cấu hình → tắt. */
export async function getAutoCancelMinutes(): Promise<number> {
  const setting = await db.siteSetting.findUnique({ where: { id: "site" }, select: { autoCancelMinutes: true } });
  return setting?.autoCancelMinutes ?? 0;
}

/** Hạn nhận đơn của đơn còn "Mới"; null khi tắt tự huỷ. */
export function autoCancelAt(createdAt: Date, minutes: number): Date | null {
  return minutes > 0 ? new Date(createdAt.getTime() + minutes * 60_000) : null;
}

const BATCH = 50;

/**
 * Huỷ các đơn còn "Mới" quá `autoCancelMinutes` phút (lý do NOT_CONFIRMED), mỗi đơn 1 dòng nhật ký "Hệ thống".
 * Chưa có job định kỳ (G5) nên gọi mỗi khi đọc đơn: trang Đơn hàng, menu CMS, trang theo dõi đơn của khách.
 * `updateMany … status: NEW` nên chạy song song / nhân viên vừa bấm nhận đơn cũng không huỷ nhầm.
 */
export async function expireUnconfirmedOrders(now = new Date()): Promise<{ minutes: number; cancelled: number }> {
  const minutes = await getAutoCancelMinutes();
  if (minutes <= 0) return { minutes, cancelled: 0 };
  const cutoff = new Date(now.getTime() - minutes * 60_000);
  const due = await db.order.findMany({
    where: { status: "NEW", createdAt: { lt: cutoff } },
    select: { id: true, code: true },
    orderBy: { createdAt: "asc" },
    take: BATCH,
  });
  let cancelled = 0;
  for (const order of due) {
    const done = await db.$transaction(async (tx) => {
      const updated = await tx.order.updateMany({
        where: { id: order.id, status: "NEW" },
        data: { status: "CANCELLED", cancelReason: "NOT_CONFIRMED", statusChangedAt: now },
      });
      if (updated.count === 0) return false;
      await recordAudit(
        SYSTEM_ACTOR,
        {
          action: "UPDATE",
          entityType: "Order",
          entityId: order.id,
          summary: `Đơn ${order.code}: tự huỷ vì quán chưa nhận sau ${minutes} phút`,
          changes: { status: { from: "NEW", to: "CANCELLED" }, cancelReason: { from: null, to: "NOT_CONFIRMED" } },
        },
        tx,
      );
      return true;
    });
    if (done) cancelled++;
  }
  return { minutes, cancelled };
}
