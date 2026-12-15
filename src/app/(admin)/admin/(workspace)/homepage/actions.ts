"use server";

import { refresh } from "next/cache";
import type { Prisma } from "@/generated/prisma/client";
import type { FormState } from "@/lib/form-state";
import { describeChanges, diffFields } from "@/server/audit/describe";
import { recordAudit } from "@/server/audit/log";
import { requireRole } from "@/server/auth/session";
import { db } from "@/server/db";
import { behindSettingSchema, bowlSettingSchema, listErrorMessage, readBehindForm, readBowlForm } from "@/server/home/schemas";
import { fieldErrorsOf } from "@/server/menu/schemas";
import { refreshPublicContent } from "@/server/public-cache";

const SITE_ID = "site";
const NO_SITE = "Chưa có nội dung website. Hãy lưu trang Nội dung website một lần trước.";

/** Kiểm tra mọi id ảnh / món còn tồn tại (người khác có thể vừa xoá trong lúc đang sửa). */
async function missingRefs(imageIds: (string | null)[], itemIds: (string | null)[]): Promise<string | null> {
  const images = [...new Set(imageIds.filter((id): id is string => Boolean(id)))];
  const items = [...new Set(itemIds.filter((id): id is string => Boolean(id)))];
  const [foundImages, foundItems] = await Promise.all([
    images.length ? db.mediaAsset.count({ where: { id: { in: images } } }) : 0,
    items.length ? db.menuItem.count({ where: { id: { in: items } } }) : 0,
  ]);
  if (foundImages !== images.length) return "Ảnh đã chọn không còn trong thư viện. Hãy chọn lại.";
  if (foundItems !== items.length) return "Món đã chọn không còn trong thực đơn. Hãy chọn lại.";
  return null;
}

/** Lưu "Giải phẫu tô phở": ảnh, chữ, món ở màn kết + toàn bộ điểm chạm (thay cả danh sách). Chỉ ADMIN. */
export async function saveBowl(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await requireRole("ADMIN");
  const raw = readBowlForm(formData);
  const parsed = bowlSettingSchema.safeParse(raw);
  if (!parsed.success) {
    const errors = fieldErrorsOf(parsed.error);
    const partsError = parsed.error.issues.some((issue) => issue.path[0] === "parts");
    return {
      status: "error",
      message: partsError ? listErrorMessage(parsed.error, "Điểm") : "Kiểm tra lại các ô báo lỗi.",
      fieldErrors: errors,
      values: raw,
    };
  }
  const { parts, ...setting } = parsed.data;
  const missing = await missingRefs([setting.bowlImageId], [setting.bowlItemId, ...parts.map((p) => p.menuItemId)]);
  if (missing) return { status: "error", message: missing, values: raw };

  const before = await db.siteSetting.findUnique({
    where: { id: SITE_ID },
    select: { bowlImageId: true, bowlTitleVi: true, bowlTitleEn: true, bowlIntroVi: true, bowlIntroEn: true, bowlItemId: true },
  });
  if (!before) return { status: "error", message: NO_SITE, values: raw };
  const beforeParts = await db.bowlPart.findMany({
    orderBy: { displayOrder: "asc" },
    select: { x: true, y: true, nameVi: true, nameEn: true, factVi: true, factEn: true, menuItemId: true },
  });
  const changes = diffFields(before, setting);
  const partsChanged = JSON.stringify(beforeParts) !== JSON.stringify(parts);
  if (partsChanged) {
    changes.bowlParts = { from: beforeParts.map((p) => p.nameVi), to: parts.map((p) => p.nameVi) };
  }
  if (Object.keys(changes).length === 0) return { status: "success", message: "Không có gì thay đổi." };

  await db.$transaction(async (tx) => {
    await tx.siteSetting.update({ where: { id: SITE_ID }, data: setting });
    if (partsChanged) {
      await tx.bowlPart.deleteMany();
      await tx.bowlPart.createMany({ data: parts.map((part, i) => ({ ...part, displayOrder: (i + 1) * 10 })) });
    }
    await recordAudit(
      user,
      {
        action: "UPDATE",
        entityType: "SiteSetting",
        entityId: SITE_ID,
        summary: `Sửa Giải phẫu tô phở: ${describeChanges(changes)}`,
        changes: changes as Prisma.InputJsonValue,
      },
      tx,
    );
  });
  refreshPublicContent();
  refresh();
  return { status: "success", message: "Đã lưu. Trang chủ đã cập nhật." };
}

/** Lưu "Đằng sau mỗi tô phở": tiêu đề + toàn bộ khoảnh khắc (thay cả danh sách). Chỉ ADMIN. */
export async function saveBehind(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await requireRole("ADMIN");
  const raw = readBehindForm(formData);
  const parsed = behindSettingSchema.safeParse(raw);
  if (!parsed.success) {
    const momentsError = parsed.error.issues.some((issue) => issue.path[0] === "moments");
    return {
      status: "error",
      message: momentsError ? listErrorMessage(parsed.error, "Khoảnh khắc") : "Kiểm tra lại các ô báo lỗi.",
      fieldErrors: fieldErrorsOf(parsed.error),
      values: raw,
    };
  }
  const { moments, ...setting } = parsed.data;
  const missing = await missingRefs(moments.map((m) => m.imageId), []);
  if (missing) return { status: "error", message: missing, values: raw };

  const before = await db.siteSetting.findUnique({
    where: { id: SITE_ID },
    select: { behindTitleVi: true, behindTitleEn: true },
  });
  if (!before) return { status: "error", message: NO_SITE, values: raw };
  const beforeMoments = await db.behindMoment.findMany({
    orderBy: { displayOrder: "asc" },
    select: { timeVi: true, timeEn: true, titleVi: true, titleEn: true, textVi: true, textEn: true, imageId: true },
  });
  const changes = diffFields(before, setting);
  const momentsChanged = JSON.stringify(beforeMoments) !== JSON.stringify(moments);
  if (momentsChanged) {
    changes.behindMoments = { from: beforeMoments.map((m) => m.titleVi), to: moments.map((m) => m.titleVi) };
  }
  if (Object.keys(changes).length === 0) return { status: "success", message: "Không có gì thay đổi." };

  await db.$transaction(async (tx) => {
    await tx.siteSetting.update({ where: { id: SITE_ID }, data: setting });
    if (momentsChanged) {
      await tx.behindMoment.deleteMany();
      await tx.behindMoment.createMany({ data: moments.map((moment, i) => ({ ...moment, displayOrder: (i + 1) * 10 })) });
    }
    await recordAudit(
      user,
      {
        action: "UPDATE",
        entityType: "SiteSetting",
        entityId: SITE_ID,
        summary: `Sửa Đằng sau mỗi tô phở: ${describeChanges(changes)}`,
        changes: changes as Prisma.InputJsonValue,
      },
      tx,
    );
  });
  refreshPublicContent();
  refresh();
  return { status: "success", message: "Đã lưu. Trang chủ đã cập nhật." };
}
