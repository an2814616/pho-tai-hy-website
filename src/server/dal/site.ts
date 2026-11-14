import { io } from "next/cache";
import { cache } from "react";
import type { MediaImage } from "@/lib/media";
import { db } from "@/server/db";

const imageSelect = {
  select: { storageKey: true, widths: true, width: true, height: true, altVi: true, altEn: true },
} as const;

export type PublicSiteSetting = {
  heroTitleVi: string;
  heroTitleEn: string | null;
  heroTextVi: string;
  heroTextEn: string | null;
  heroImage: MediaImage | null;
  storyTitleVi: string;
  storyTitleEn: string | null;
  storyVi: string;
  storyEn: string | null;
  storyImage: MediaImage | null;
  establishedYear: number | null;
  facebookUrl: string | null;
  instagramUrl: string | null;
  tiktokUrl: string | null;
  seoDescriptionVi: string | null;
  seoDescriptionEn: string | null;
};

/**
 * Nội dung chung của website. Đọc lúc có request (`io()`), gọi bên trong `<Suspense>`
 * hoặc trong `generateMetadata`. Chưa có dòng nào (chưa seed) → null, trang tự dùng nội dung mặc định.
 */
export const getSiteSetting = cache(async (): Promise<PublicSiteSetting | null> => {
  await io();
  return db.siteSetting.findUnique({
    where: { id: "site" },
    select: {
      heroTitleVi: true,
      heroTitleEn: true,
      heroTextVi: true,
      heroTextEn: true,
      heroImage: imageSelect,
      storyTitleVi: true,
      storyTitleEn: true,
      storyVi: true,
      storyEn: true,
      storyImage: imageSelect,
      establishedYear: true,
      facebookUrl: true,
      instagramUrl: true,
      tiktokUrl: true,
      seoDescriptionVi: true,
      seoDescriptionEn: true,
    },
  });
});

export type OrderingSettings = {
  orderingEnabled: boolean;
  deliveryEnabled: boolean;
  deliveryNoteVi: string | null;
  deliveryNoteEn: string | null;
};

const ORDERING_OFF: OrderingSettings = {
  orderingEnabled: false,
  deliveryEnabled: false,
  deliveryNoteVi: null,
  deliveryNoteEn: null,
};

/**
 * Công tắc đặt hàng online (ADR 0002). Đọc lúc có request, gọi trong `<Suspense>`.
 * Chưa có dòng SiteSetting → coi như tắt. Giao hàng chỉ bật khi nhận đơn cũng bật.
 */
export const getOrderingSettings = cache(async (): Promise<OrderingSettings> => {
  await io();
  const row = await db.siteSetting.findUnique({
    where: { id: "site" },
    select: { orderingEnabled: true, deliveryEnabled: true, deliveryNoteVi: true, deliveryNoteEn: true },
  });
  if (!row?.orderingEnabled) return ORDERING_OFF;
  return row;
});

/** Tách văn bản thuần thành các đoạn (cách nhau bằng dòng trống). */
export function paragraphs(text: string): string[] {
  return text
    .split(/\r?\n\s*\r?\n/)
    .map((p) => p.trim())
    .filter(Boolean);
}
