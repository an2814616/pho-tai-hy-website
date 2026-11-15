"use server";

import { refresh } from "next/cache";
import type { Prisma } from "@/generated/prisma/client";
import type { FormState } from "@/lib/form-state";
import { describeChanges, diffFields } from "@/server/audit/describe";
import { recordAudit } from "@/server/audit/log";
import { requireRole } from "@/server/auth/session";
import { db } from "@/server/db";
import { fieldErrorsOf } from "@/server/menu/schemas";
import { refreshPublicContent } from "@/server/public-cache";
import { orderingSettingSchema, readOrderingSettingForm } from "@/server/site/schemas";

const SITE_ID = "site";

const ORDERING_FIELDS = {
  orderingEnabled: true,
  deliveryEnabled: true,
  deliveryNoteVi: true,
  deliveryNoteEn: true,
  deliveryFeePerKm: true,
  deliveryMaxMeters: true,
  deliveryMinFee: true,
  freeDeliveryFrom: true,
  surchargeAmount: true,
  surchargeLabelVi: true,
  surchargeLabelEn: true,
  autoCancelMinutes: true,
} as const;

/** Lưu công tắc đặt hàng online, ghi chú + bảng phí giao (ADR 0003). Chỉ ADMIN, có ghi nhật ký. */
export async function saveOrderingSetting(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await requireRole("ADMIN");
  const raw = readOrderingSettingForm(formData);
  const parsed = orderingSettingSchema.safeParse(raw);
  if (!parsed.success) {
    return { status: "error", message: "Kiểm tra lại các ô báo lỗi.", fieldErrors: fieldErrorsOf(parsed.error), values: raw };
  }
  const data = parsed.data;

  const before = await db.siteSetting.findUnique({
    where: { id: SITE_ID },
    select: ORDERING_FIELDS,
  });
  if (!before) {
    return {
      status: "error",
      message: "Chưa có nội dung website. Hãy lưu mục “Nội dung website” trước.",
      values: raw,
    };
  }

  const changes = diffFields(before, data);
  if (Object.keys(changes).length === 0) return { status: "success", message: "Không có gì thay đổi." };

  await db.$transaction(async (tx) => {
    await tx.siteSetting.update({ where: { id: SITE_ID }, data });
    await recordAudit(
      user,
      {
        action: "UPDATE",
        entityType: "SiteSetting",
        entityId: SITE_ID,
        summary: `Sửa đặt hàng online: ${describeChanges(changes)}`,
        changes: changes as Prisma.InputJsonValue,
      },
      tx,
    );
  });
  refreshPublicContent();
  refresh();
  return {
    status: "success",
    message: data.orderingEnabled
      ? "Đã lưu. Website đang NHẬN đơn – nhớ mở trang Đơn hàng để theo dõi."
      : "Đã lưu. Website đã TẮT nhận đơn (khách không thấy nút thêm vào giỏ).",
  };
}
