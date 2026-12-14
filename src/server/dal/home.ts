import type { MediaImage } from "@/lib/media";
import { db } from "@/server/db";
import { cachePublicContent } from "@/server/public-cache";

const imageSelect = {
  select: { storageKey: true, widths: true, width: true, height: true, altVi: true, altEn: true },
} as const;

/** Món được nhắc trong trò chơi – chỉ món đang hiện trên website mới có link. */
const linkedItemSelect = {
  select: {
    slug: true,
    nameVi: true,
    nameEn: true,
    price: true,
    priceMax: true,
    isActive: true,
    isAvailable: true,
    category: { select: { isActive: true } },
  },
} as const;

export type BowlLinkedItem = {
  slug: string;
  nameVi: string;
  nameEn: string | null;
  price: number;
  priceMax: number | null;
  isAvailable: boolean;
};

export type PublicBowlPart = {
  id: string;
  x: number;
  y: number;
  nameVi: string;
  nameEn: string | null;
  factVi: string;
  factEn: string | null;
  item: BowlLinkedItem | null;
};

export type PublicBowl = {
  image: MediaImage;
  titleVi: string | null;
  titleEn: string | null;
  introVi: string | null;
  introEn: string | null;
  parts: PublicBowlPart[];
  finale: BowlLinkedItem | null;
};

type LinkedRow = {
  slug: string;
  nameVi: string;
  nameEn: string | null;
  price: number;
  priceMax: number | null;
  isActive: boolean;
  isAvailable: boolean;
  category: { isActive: boolean };
} | null;

function visibleItem(row: LinkedRow): BowlLinkedItem | null {
  if (!row || !row.isActive || !row.category.isActive) return null;
  return {
    slug: row.slug,
    nameVi: row.nameVi,
    nameEn: row.nameEn,
    price: row.price,
    priceMax: row.priceMax,
    isAvailable: row.isAvailable,
  };
}

/** Ít nhất bấy nhiêu điểm chạm mới thành "trò chơi" – ít hơn thì trang chủ ẩn phần này. */
export const MIN_BOWL_PARTS = 2;

/**
 * "Giải phẫu tô phở" cho trang chủ. Có cache như nội dung CMS khác (Server Action gọi refreshPublicContent()).
 * Chưa có ảnh hoặc chưa đủ điểm chạm → null (trang chủ không hiện phần này).
 */
export async function getBowl(): Promise<PublicBowl | null> {
  "use cache";
  cachePublicContent();
  const [site, parts] = await Promise.all([
    db.siteSetting.findUnique({
      where: { id: "site" },
      select: {
        bowlImage: imageSelect,
        bowlTitleVi: true,
        bowlTitleEn: true,
        bowlIntroVi: true,
        bowlIntroEn: true,
        bowlItem: linkedItemSelect,
      },
    }),
    db.bowlPart.findMany({
      orderBy: { displayOrder: "asc" },
      select: {
        id: true,
        x: true,
        y: true,
        nameVi: true,
        nameEn: true,
        factVi: true,
        factEn: true,
        menuItem: linkedItemSelect,
      },
    }),
  ]);
  if (!site?.bowlImage || parts.length < MIN_BOWL_PARTS) return null;
  return {
    image: site.bowlImage,
    titleVi: site.bowlTitleVi,
    titleEn: site.bowlTitleEn,
    introVi: site.bowlIntroVi,
    introEn: site.bowlIntroEn,
    finale: visibleItem(site.bowlItem),
    parts: parts.map(({ menuItem, ...part }) => ({ ...part, item: visibleItem(menuItem) })),
  };
}

export type PublicBehindMoment = {
  id: string;
  timeVi: string | null;
  timeEn: string | null;
  titleVi: string;
  titleEn: string | null;
  textVi: string;
  textEn: string | null;
  image: MediaImage | null;
};

export type PublicBehind = { titleVi: string | null; titleEn: string | null; moments: PublicBehindMoment[] };

/** "Đằng sau mỗi tô phở" cho trang chủ (có cache). Chưa có khoảnh khắc nào → null. */
export async function getBehind(): Promise<PublicBehind | null> {
  "use cache";
  cachePublicContent();
  const [site, moments] = await Promise.all([
    db.siteSetting.findUnique({ where: { id: "site" }, select: { behindTitleVi: true, behindTitleEn: true } }),
    db.behindMoment.findMany({
      orderBy: { displayOrder: "asc" },
      select: {
        id: true,
        timeVi: true,
        timeEn: true,
        titleVi: true,
        titleEn: true,
        textVi: true,
        textEn: true,
        image: imageSelect,
      },
    }),
  ]);
  if (moments.length === 0) return null;
  return { titleVi: site?.behindTitleVi ?? null, titleEn: site?.behindTitleEn ?? null, moments };
}
