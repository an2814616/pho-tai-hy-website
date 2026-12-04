"use server";

import { refresh } from "next/cache";
import { z } from "zod";
import { recordAudit } from "@/server/audit/log";
import { requireUser } from "@/server/auth/session";
import { newOrdersSnapshot, type NewOrdersSnapshot } from "@/server/dal/admin-orders";
import { db } from "@/server/db";
import type { FormState } from "@/lib/form-state";
import { CANCEL_REASON_LABEL, cancelOrderSchema } from "@/server/orders/cancel";
import { nextStatuses, ORDER_STATUS_LABEL, ORDER_STATUSES } from "@/server/orders/status";
import { refreshPublicContent } from "@/server/public-cache";

const statusSchema = z.enum(ORDER_STATUSES);
const idSchema = z.string().min(1).max(64);

/**
 * Đổi trạng thái đơn (ADMIN + EDITOR). `from` = trạng thái người bấm đang thấy: đơn đã bị người khác đổi
 * (hoặc bấm lặp) thì không làm gì. Chỉ cho các bước trong `nextStatuses` (theo mang về / giao).
 * Nhật ký chỉ ghi mã đơn + trạng thái, không ghi dữ liệu khách.
 */
export async function setOrderStatus(id: string, from: string, to: string): Promise<void> {
  const user = await requireUser();
  const safeId = idSchema.parse(id);
  const fromStatus = statusSchema.parse(from);
  const toStatus = statusSchema.parse(to);
  if (toStatus === "CANCELLED") return; // huỷ phải qua cancelOrder (bắt buộc lý do)

  await db.$transaction(async (tx) => {
    const order = await tx.order.findUnique({ where: { id: safeId }, select: { code: true, fulfillment: true } });
    if (!order || !nextStatuses(fromStatus, order.fulfillment).includes(toStatus)) return;
    const updated = await tx.order.updateMany({
      where: { id: safeId, status: fromStatus },
      data: { status: toStatus, statusChangedAt: new Date() },
    });
    if (updated.count === 0) return; // đã đổi trước đó → bỏ qua
    await recordAudit(
      user,
      {
        action: "UPDATE",
        entityType: "Order",
        entityId: safeId,
        summary: `Đơn ${order.code}: ${ORDER_STATUS_LABEL[fromStatus]} → ${ORDER_STATUS_LABEL[toStatus]}`,
        changes: { status: { from: fromStatus, to: toStatus } },
      },
      tx,
    );
  });
  refresh();
}

/** Chuông báo đơn mới: số đơn Mới + giờ đơn Mới gần nhất (mọi trang CMS hỏi mỗi 15 giây). */
export async function pollNewOrders(): Promise<NewOrdersSnapshot> {
  return newOrdersSnapshot();
}

/**
 * Huỷ đơn kèm lý do (ADMIN + EDITOR). Ghi chú nội bộ không vào nhật ký (có thể chứa thông tin khách).
 */
export async function cancelOrder(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await requireUser();
  const reasonRaw = formData.get("reason");
  const noteRaw = formData.get("note");
  const parsed = cancelOrderSchema.safeParse({
    id: formData.get("id"),
    from: formData.get("from"),
    reason: reasonRaw ?? undefined,
    note: noteRaw ?? "",
  });
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      const key = String(issue.path[0] ?? "form");
      fieldErrors[key] ??= issue.message;
    }
    return {
      status: "error",
      message: "Chưa huỷ được – xem lỗi bên dưới.",
      fieldErrors,
      values: { reason: typeof reasonRaw === "string" ? reasonRaw : "", note: typeof noteRaw === "string" ? noteRaw : "" },
    };
  }
  const { id, from, reason, note } = parsed.data;

  const done = await db.$transaction(async (tx) => {
    const order = await tx.order.findUnique({ where: { id }, select: { code: true, fulfillment: true } });
    if (!order || !nextStatuses(from, order.fulfillment).includes("CANCELLED")) return false;
    const updated = await tx.order.updateMany({
      where: { id, status: from },
      data: { status: "CANCELLED", cancelReason: reason, cancelNote: note, statusChangedAt: new Date() },
    });
    if (updated.count === 0) return false;
    await recordAudit(
      user,
      {
        action: "UPDATE",
        entityType: "Order",
        entityId: id,
        summary: `Đơn ${order.code}: ${ORDER_STATUS_LABEL[from]} → Đã huỷ (${CANCEL_REASON_LABEL[reason]})`,
        changes: { status: { from, to: "CANCELLED" }, cancelReason: { from: null, to: reason } },
      },
      tx,
    );
    return true;
  });
  refresh();
  return done
    ? { status: "success", message: "Đã huỷ đơn." }
    : { status: "error", message: "Đơn vừa được người khác cập nhật – xem lại trạng thái." };
}

/**
 * Bật/tắt phụ phí mưa / cao điểm (ADR 0003 D4) – nhân viên trực (ADMIN + EDITOR) bấm trên trang Đơn hàng.
 * Chỉ ảnh hưởng đơn đặt SAU khi bấm: khách đang ở trang giỏ sẽ thấy tổng mới khi bấm đặt (máy chủ tính lại).
 */
export async function setSurcharge(enabled: boolean): Promise<void> {
  const user = await requireUser();
  const on = z.boolean().parse(enabled);
  await db.$transaction(async (tx) => {
    const before = await tx.siteSetting.findUnique({
      where: { id: "site" },
      select: { surchargeEnabled: true, surchargeAmount: true },
    });
    if (!before || before.surchargeEnabled === on || (on && before.surchargeAmount <= 0)) return;
    await tx.siteSetting.update({ where: { id: "site" }, data: { surchargeEnabled: on } });
    await recordAudit(
      user,
      {
        action: "UPDATE",
        entityType: "SiteSetting",
        entityId: "site",
        summary: on ? `Bật phụ phí giao ${before.surchargeAmount.toLocaleString("vi-VN")}đ` : "Tắt phụ phí giao",
        changes: { surchargeEnabled: { from: !on, to: on } },
      },
      tx,
    );
  });
  refreshPublicContent(); // phụ phí nằm trong bảng giá trang giỏ hàng (getOrderingSettings có cache)
  refresh();
}
