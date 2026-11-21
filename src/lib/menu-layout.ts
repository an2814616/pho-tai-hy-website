/** Kiểu hiển thị danh mục chọn trong CMS (khớp enum `MenuCategoryLayout` trong Prisma). */
export const CATEGORY_LAYOUTS = ["AUTO", "CARDS", "LIST"] as const;
export type CategoryLayout = (typeof CATEGORY_LAYOUTS)[number];

/** Nhãn + giải thích trong form danh mục ở CMS. */
export const CATEGORY_LAYOUT_LABEL: Record<CategoryLayout, { label: string; hint: string }> = {
  AUTO: { label: "Tự động", hint: "Có món có ảnh thì hiện thẻ, không thì hiện dòng." },
  CARDS: { label: "Thẻ có ảnh", hint: "Luôn hiện thẻ; món chưa có ảnh là thẻ không ảnh." },
  LIST: { label: "Dòng như thực đơn in", hint: "Tên · · · giá, không hiện ảnh. Hợp với nước uống, món thêm." },
};

/**
 * Danh mục hiện dạng thẻ (`"cards"`) hay dòng (`"rows"`) trên trang Thực đơn.
 * AUTO giữ cách cũ: có ít nhất một món có ảnh → thẻ.
 */
export function resolveCategoryLayout(layout: CategoryLayout, items: { image: unknown }[]): "cards" | "rows" {
  if (layout === "CARDS") return "cards";
  if (layout === "LIST") return "rows";
  return items.some((item) => item.image) ? "cards" : "rows";
}
