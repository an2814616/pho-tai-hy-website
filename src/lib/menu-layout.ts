/** Kiểu hiển thị danh mục chọn trong CMS (khớp enum `MenuCategoryLayout` trong Prisma). */
export const CATEGORY_LAYOUTS = ["AUTO", "SHOWCASE", "CARDS", "LIST", "PRICE_TAGS"] as const;
export type CategoryLayout = (typeof CATEGORY_LAYOUTS)[number];

/** "Tự động" chuyển sang Trưng bày khi danh mục có từ chừng này món – dưới mức này danh sách dài cũng không ngộp. */
export const SHOWCASE_MIN_ITEMS = 6;

/** Nhãn + giải thích trong form danh mục ở CMS. */
export const CATEGORY_LAYOUT_LABEL: Record<CategoryLayout, { label: string; hint: string }> = {
  AUTO: {
    label: "Tự động",
    hint: `Từ ${SHOWCASE_MIN_ITEMS} món trở lên → Trưng bày. Ít hơn: có món có ảnh thì hiện thẻ, không thì hiện dòng.`,
  },
  SHOWCASE: {
    label: "Trưng bày",
    hint: "Món ★ đầu tiên có ảnh là ảnh lớn mở đầu, các món có ảnh khác thành lưới ảnh, món chưa có ảnh là bảng giá tên · giá · mô tả.",
  },
  CARDS: { label: "Thẻ có ảnh", hint: "Luôn hiện thẻ; món chưa có ảnh là thẻ không ảnh." },
  LIST: { label: "Dòng như thực đơn in", hint: "Tên · · · giá, không hiện ảnh. Hợp với nước uống, món thêm." },
  PRICE_TAGS: {
    label: "Thẻ giá",
    hint: "Lưới thẻ nhỏ tên + giá, không ảnh, không mô tả. Gọn nhất – hợp với topping, món gọi thêm.",
  },
};

export type ResolvedLayout = "showcase" | "cards" | "rows" | "tags";

/**
 * Cách hiện danh mục trên trang Thực đơn. AUTO: từ `SHOWCASE_MIN_ITEMS` món → trưng bày; ít hơn giữ cách cũ
 * (có ít nhất một món có ảnh → thẻ, không → dòng).
 */
export function resolveCategoryLayout(layout: CategoryLayout, items: { image: unknown }[]): ResolvedLayout {
  if (layout === "SHOWCASE") return "showcase";
  if (layout === "CARDS") return "cards";
  if (layout === "LIST") return "rows";
  if (layout === "PRICE_TAGS") return "tags";
  if (items.length >= SHOWCASE_MIN_ITEMS) return "showcase";
  return items.some((item) => item.image) ? "cards" : "rows";
}

type EditorialItem = { isFeatured: boolean; isAvailable: boolean; image: unknown };

/**
 * Danh mục trưng bày: món chủ lực = món ★ còn bán có ảnh đầu tiên → món còn bán có ảnh → không có.
 * Các món có ảnh khác vào lưới ảnh, món chưa có ảnh vào bảng giá; cả hai giữ thứ tự CMS.
 */
export function splitEditorial<T extends EditorialItem>(items: T[]): { lead: T | null; photos: T[]; list: T[] } {
  const candidates = items.filter((item) => item.isAvailable && item.image);
  const lead = candidates.find((item) => item.isFeatured) ?? candidates[0] ?? null;
  return {
    lead,
    photos: items.filter((item) => item.image && item !== lead),
    list: items.filter((item) => !item.image),
  };
}
