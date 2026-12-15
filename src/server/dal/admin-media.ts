import { requireUser } from "@/server/auth/session";
import { db } from "@/server/db";

/** Thư viện ảnh cho CMS, mới nhất trước, kèm số món đang dùng. */
export async function getAdminMedia() {
  await requireUser();
  return db.mediaAsset.findMany({
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      storageKey: true,
      originalName: true,
      width: true,
      height: true,
      widths: true,
      sizeBytes: true,
      altVi: true,
      altEn: true,
      createdAt: true,
      _count: { select: { menuItems: true, heroFor: true, storyFor: true, pageBanners: true, heroSlides: true, postCovers: true, bowlFor: true, behindMoments: true } },
    },
  });
}

export type AdminMediaAsset = Awaited<ReturnType<typeof getAdminMedia>>[number];

/** Ảnh để chọn trong form món. */
export async function getMediaOptions() {
  await requireUser();
  return db.mediaAsset.findMany({
    orderBy: { createdAt: "desc" },
    select: { id: true, storageKey: true, widths: true, width: true, height: true, altVi: true, originalName: true },
  });
}

export type MediaOption = Awaited<ReturnType<typeof getMediaOptions>>[number];
