/** Kiểu hiển thị danh mục chọn trong CMS (khớp enum `MenuCategoryLayout` trong Prisma). */
export const CATEGORY_LAYOUTS = ["AUTO", "SHOWCASE", "CARDS", "LIST", "PRICE_TAGS"] as const;
export type CategoryLayout = (typeof CATEGORY_LAYOUTS)[number];

/** "Tự động" chuyển sang Trưng bày khi danh mục có từ chừng này món – dưới mức này danh sách dài cũng không ngộp. */
export const SHOWCASE_MIN_ITEMS = 6;

/** Số món ★ Nổi bật tối đa hiện ảnh lớn ở đầu danh mục Trưng bày; món ★ thứ 4 trở đi nằm trong danh sách. */
export const FEATURED_MAX = 3;

/** Nhãn + giải thích trong form danh mục ở CMS. */
export const CATEGORY_LAYOUT_LABEL: Record<CategoryLayout, { label: string; hint: string }> = {
  AUTO: {
    label: "Tự động",
    hint: `Từ ${SHOWCASE_MIN_ITEMS} món trở lên → Trưng bày. Ít hơn: có món có ảnh thì hiện thẻ, không thì hiện dòng.`,
  },
  SHOWCASE: {
    label: "Trưng bày",
    hint: `Tối đa ${FEATURED_MAX} món ★ Nổi bật hiện ảnh lớn ở trên, các món còn lại là danh sách gọn tên · giá. Hợp với danh mục nhiều món.`,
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

/** Danh mục trưng bày: tối đa `FEATURED_MAX` món ★ (theo thứ tự CMS) lên đầu, phần còn lại giữ thứ tự vào danh sách. */
export function splitFeatured<T extends { isFeatured: boolean }>(items: T[]): { featured: T[]; rest: T[] } {
  const featured = items.filter((item) => item.isFeatured).slice(0, FEATURED_MAX);
  return { featured, rest: items.filter((item) => !featured.includes(item)) };
}
