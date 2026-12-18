import type { MediaImage } from "@/lib/media";
import { db } from "@/server/db";
import { DEFAULT_BOWL_PARTS, dishKey, pickBowlDish } from "@/server/home/bowl-default";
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
 * CMS chưa có ảnh / chưa đủ điểm chạm → bản mặc định (defaultBowl); chỉ null khi không có món Phở Thập Cẩm có ảnh.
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
  if (!site?.bowlImage || parts.length < MIN_BOWL_PARTS) {
    // CMS chưa lưu (hoặc chưa đủ điểm) → trò chơi chạy bằng bản mặc định, chủ quán không phải làm gì.
    return defaultBowl({
      titleVi: site?.bowlTitleVi ?? null,
      titleEn: site?.bowlTitleEn ?? null,
      introVi: site?.bowlIntroVi ?? null,
      introEn: site?.bowlIntroEn ?? null,
    });
  }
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

/**
 * Bản mặc định (bowl-default.ts): ảnh của món Phở Thập Cẩm đang hiện trên web + 7 điểm chạm; mỗi điểm gắn link tới món
 * cùng tên nếu còn. Không có món Phở Thập Cẩm có ảnh → null (trang chủ không có nút trò chơi).
 */
async function defaultBowl(text: Pick<PublicBowl, "titleVi" | "titleEn" | "introVi" | "introEn">): Promise<PublicBowl | null> {
  const items = await db.menuItem.findMany({
    where: { isActive: true, category: { isActive: true } },
    select: { slug: true, nameVi: true, nameEn: true, price: true, priceMax: true, isAvailable: true, image: imageSelect },
  });
  const dish = pickBowlDish(items.filter((item) => item.image));
  if (!dish?.image) return null;
  const byName = new Map(items.map((item) => [dishKey(item.nameVi), item]));
  const link = (item: (typeof items)[number]): BowlLinkedItem => ({
    slug: item.slug,
    nameVi: item.nameVi,
    nameEn: item.nameEn,
    price: item.price,
    priceMax: item.priceMax,
    isAvailable: item.isAvailable,
  });
  return {
    ...text,
    image: dish.image,
    finale: link(dish),
    parts: DEFAULT_BOWL_PARTS.map(({ dishVi, ...part }, index) => {
      const item = dishVi ? byName.get(dishKey(dishVi)) : undefined;
      return { ...part, id: `default-${index}`, item: item ? link(item) : null };
    }),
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
