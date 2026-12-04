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
import { PAGE_BANNER_PAGES, pageBannerField, type PageBannerPage } from "@/lib/page-banners";
import {
  heroSlideCaptionsSchema,
  heroSlideIdsSchema,
  pageBannersSchema,
  readPageBannersForm,
  readSiteSettingForm,
  SITE_SETTING_KEYS,
  siteSettingSchema,
} from "@/server/site/schemas";

const SITE_ID = "site";

/** Lưu nội dung website (trang chủ + chuỗi ảnh, câu chuyện, ảnh đầu các trang, mạng xã hội, SEO). Chỉ ADMIN. */
export async function saveSiteSetting(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await requireRole("ADMIN");
  const rawBanners = readPageBannersForm(formData);
  const raw = {
    ...readSiteSettingForm(formData),
    heroSlideIds: text(formData, "heroSlideIds"),
    heroSlideCaptions: text(formData, "heroSlideCaptions"),
    ...rawBanners,
  };
  const parsed = siteSettingSchema.safeParse(raw);
  const parsedSlides = heroSlideIdsSchema.safeParse(raw.heroSlideIds);
  const parsedCaptions = heroSlideCaptionsSchema.safeParse(raw.heroSlideCaptions);
  const parsedBanners = pageBannersSchema.safeParse(rawBanners);
  if (!parsed.success || !parsedSlides.success || !parsedCaptions.success || !parsedBanners.success) {
    return {
      status: "error",
      message: "Kiểm tra lại các ô báo lỗi.",
      fieldErrors: {
        ...(parsed.success ? {} : fieldErrorsOf(parsed.error)),
        ...(parsedSlides.success ? {} : { heroSlideIds: parsedSlides.error.issues[0]?.message }),
        ...(parsedCaptions.success ? {} : { heroSlideIds: parsedCaptions.error.issues[0]?.message }),
        ...(parsedBanners.success ? {} : fieldErrorsOf(parsedBanners.error)),
      },
      values: raw,
    };
  }
  const data = parsed.data;
  const slideIds = parsedSlides.data;
  // Chú thích theo đúng thứ tự ảnh trong chuỗi (ảnh đã bỏ khỏi chuỗi thì bỏ chú thích).
  const slides = slideIds.map((imageId) => ({
    imageId,
    captionVi: parsedCaptions.data[imageId]?.vi ?? null,
    captionEn: parsedCaptions.data[imageId]?.en ?? null,
  }));
  const banners = parsedBanners.data;

  const imageIds = [data.heroImageId, data.storyImageId, ...slideIds, ...Object.values(banners)].filter(
    (id): id is string => Boolean(id),
  );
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
  const beforeSlides = await db.heroSlide.findMany({
    orderBy: { displayOrder: "asc" },
    select: { imageId: true, captionVi: true, captionEn: true },
  });
  const beforeSlideIds = beforeSlides.map((slide) => slide.imageId);
  const slidesChanged = beforeSlideIds.join(",") !== slideIds.join(",");
  if (slidesChanged) changes.heroSlideIds = { from: beforeSlideIds, to: slideIds };
  const captionList = (list: { captionVi: string | null; captionEn: string | null }[]) =>
    list.map((slide) => [slide.captionVi ?? "", slide.captionEn ?? ""].filter(Boolean).join(" / ") || "–");
  const captionsChanged = JSON.stringify(captionList(beforeSlides)) !== JSON.stringify(captionList(slides));
  if (captionsChanged) changes.heroSlideCaptions = { from: captionList(beforeSlides), to: captionList(slides) };
  // Ảnh đầu trang: so từng trang với bảng page_banners (trống = không có dòng = dùng ảnh trang chủ).
  const beforeBanners = await db.pageBanner.findMany({ select: { page: true, imageId: true } });
  const changedBanners: { page: PageBannerPage; imageId: string | null }[] = [];
  for (const page of PAGE_BANNER_PAGES) {
    const field = pageBannerField(page);
    const from = beforeBanners.find((banner) => banner.page === page)?.imageId ?? null;
    const to = banners[field];
    if (from !== to) {
      changes[field] = { from, to };
      changedBanners.push({ page, imageId: to });
    }
  }
  if (Object.keys(changes).length === 0) {
    return { status: "success", message: "Không có gì thay đổi." };
  }

  await db.$transaction(async (tx) => {
    await tx.siteSetting.upsert({ where: { id: SITE_ID }, create: { id: SITE_ID, ...data }, update: data });
    if (slidesChanged || captionsChanged) {
      await tx.heroSlide.deleteMany();
      await tx.heroSlide.createMany({
        data: slides.map((slide, i) => ({ ...slide, displayOrder: (i + 1) * 10 })),
      });
    }
    for (const { page, imageId } of changedBanners) {
      if (imageId) await tx.pageBanner.upsert({ where: { page }, create: { page, imageId }, update: { imageId } });
      else await tx.pageBanner.deleteMany({ where: { page } });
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
