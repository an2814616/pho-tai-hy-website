"use server";

import { refresh } from "next/cache";
import type { Prisma } from "@/generated/prisma/client";
import type { FormState } from "@/lib/form-state";
import { describeChanges, diffFields } from "@/server/audit/describe";
import { recordAudit } from "@/server/audit/log";
import { requireRole } from "@/server/auth/session";
import { db } from "@/server/db";
import { fieldErrorsOf, text } from "@/server/menu/schemas";
import { refreshPublicContent } from "@/server/public-cache";
import {
  heroSlideIdsSchema,
  readSiteSettingForm,
  SITE_SETTING_KEYS,
  siteSettingSchema,
} from "@/server/site/schemas";

const SITE_ID = "site";

/** Lưu nội dung website (trang chủ + chuỗi ảnh, câu chuyện, ảnh trang Thực đơn, mạng xã hội, SEO). Chỉ ADMIN. */
export async function saveSiteSetting(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await requireRole("ADMIN");
  const raw = { ...readSiteSettingForm(formData), heroSlideIds: text(formData, "heroSlideIds") };
  const parsed = siteSettingSchema.safeParse(raw);
  const parsedSlides = heroSlideIdsSchema.safeParse(raw.heroSlideIds);
  if (!parsed.success || !parsedSlides.success) {
    return {
      status: "error",
      message: "Kiểm tra lại các ô báo lỗi.",
      fieldErrors: {
        ...(parsed.success ? {} : fieldErrorsOf(parsed.error)),
        ...(parsedSlides.success ? {} : { heroSlideIds: parsedSlides.error.issues[0]?.message }),
      },
      values: raw,
    };
  }
  const data = parsed.data;
  const slideIds = parsedSlides.data;

  const imageIds = [data.heroImageId, data.storyImageId, data.menuImageId, ...slideIds].filter((id): id is string => Boolean(id));
  if (imageIds.length > 0) {
    const found = await db.mediaAsset.count({ where: { id: { in: imageIds } } });
    if (found !== new Set(imageIds).size) {
      return { status: "error", message: "Ảnh đã chọn không còn trong thư viện. Hãy chọn lại.", values: raw };
    }
  }

  const before = await db.siteSetting.findUnique({
    where: { id: SITE_ID },
    select: Object.fromEntries(SITE_SETTING_KEYS.map((key) => [key, true])) as Record<keyof typeof data, true>,
  });
  const changes = before ? diffFields(before, data) : diffFields({} as typeof data, data);
  const beforeSlideIds = (
    await db.heroSlide.findMany({ orderBy: { displayOrder: "asc" }, select: { imageId: true } })
  ).map((slide) => slide.imageId);
  const slidesChanged = beforeSlideIds.join(",") !== slideIds.join(",");
  if (slidesChanged) changes.heroSlideIds = { from: beforeSlideIds, to: slideIds };
  if (Object.keys(changes).length === 0) {
    return { status: "success", message: "Không có gì thay đổi." };
  }

  await db.$transaction(async (tx) => {
    await tx.siteSetting.upsert({ where: { id: SITE_ID }, create: { id: SITE_ID, ...data }, update: data });
    if (slidesChanged) {
      await tx.heroSlide.deleteMany();
      await tx.heroSlide.createMany({
        data: slideIds.map((imageId, i) => ({ imageId, displayOrder: (i + 1) * 10 })),
      });
    }
    await recordAudit(
      user,
      {
        action: before ? "UPDATE" : "CREATE",
        entityType: "SiteSetting",
        entityId: SITE_ID,
        summary: `Sửa nội dung website: ${describeChanges(changes)}`,
        changes: changes as Prisma.InputJsonValue,
      },
      tx,
    );
  });
  refreshPublicContent();
  refresh();
  return { status: "success", message: "Đã lưu. Trang công khai đã cập nhật." };
}
