"use server";

import { refresh } from "next/cache";
import { z } from "zod";
import { recordAudit } from "@/server/audit/log";
import { requireUser } from "@/server/auth/session";
import { db } from "@/server/db";
import { ORDER_STATUS_LABEL, ORDER_TRANSITIONS } from "@/server/orders/status";

const statusSchema = z.enum(["NEW", "CONFIRMED", "COMPLETED", "CANCELLED"]);
const idSchema = z.string().min(1).max(64);

/**
 * Đổi trạng thái đơn (ADMIN + EDITOR). `from` = trạng thái người bấm đang thấy: đơn đã bị người khác đổi
 * (hoặc bấm lặp) thì không làm gì. Chỉ cho các bước trong `ORDER_TRANSITIONS`.
 * Nhật ký chỉ ghi mã đơn + trạng thái, không ghi dữ liệu khách.
 */
export async function setOrderStatus(id: string, from: string, to: string): Promise<void> {
  const user = await requireUser();
  const safeId = idSchema.parse(id);
  const fromStatus = statusSchema.parse(from);
  const toStatus = statusSchema.parse(to);
  if (!ORDER_TRANSITIONS[fromStatus].includes(toStatus)) {
    refresh();
    return;
  }

  await db.$transaction(async (tx) => {
    const updated = await tx.order.updateMany({
      where: { id: safeId, status: fromStatus },
      data: { status: toStatus },
    });
    if (updated.count === 0) return; // đã đổi trước đó → bỏ qua
    const order = await tx.order.findUnique({ where: { id: safeId }, select: { code: true } });
    await recordAudit(
      user,
      {
        action: "UPDATE",
        entityType: "Order",
        entityId: safeId,
        summary: `Đơn ${order?.code ?? safeId}: ${ORDER_STATUS_LABEL[fromStatus]} → ${ORDER_STATUS_LABEL[toStatus]}`,
        changes: { status: { from: fromStatus, to: toStatus } },
      },
      tx,
    );
  });
  refresh();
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
  refresh();
}
