/** Kiểu hiển thị danh mục chọn trong CMS (khớp enum `MenuCategoryLayout` trong Prisma). */
export const CATEGORY_LAYOUTS = ["AUTO", "SHOWCASE", "CARDS", "LIST", "PRICE_TAGS"] as const;
export type CategoryLayout = (typeof CATEGORY_LAYOUTS)[number];

const ROWS_HINT = "Dòng tên · giá trên tờ thực đơn.";

/**
 * Nhãn + giải thích trong form danh mục ở CMS. Trang Thực đơn là một tờ menu in (`MenuBoard`) nên chỉ "Thẻ giá" hiện
 * khác; 4 kiểu kia giữ lại trong DB (không đổi enum) và hiện giống nhau.
 */
export const CATEGORY_LAYOUT_LABEL: Record<CategoryLayout, { label: string; hint: string }> = {
  AUTO: { label: "Tự động", hint: ROWS_HINT },
  SHOWCASE: { label: "Trưng bày", hint: `${ROWS_HINT} Hiện giống Tự động.` },
  CARDS: { label: "Thẻ có ảnh", hint: `${ROWS_HINT} Hiện giống Tự động.` },
  LIST: { label: "Dòng như thực đơn in", hint: `${ROWS_HINT} Hiện giống Tự động.` },
  PRICE_TAGS: {
    label: "Thẻ giá",
    hint: "Ô Món thêm: tên + nhãn giá “+30K”, nằm cuối khung Phở bò. Trang riêng của từng món không đưa lên Google.",
  },
};

type BoardCategory = { layout: CategoryLayout; nameVi: string };

export type BoardBox<T> = { kind: "pho" | "other"; categories: T[]; extras: T[] };

/** Món thêm: danh mục kiểu Thẻ giá, hoặc tên bắt đầu bằng "Topping" / "Món thêm". */
export function isExtras(category: BoardCategory): boolean {
  return category.layout === "PRICE_TAGS" || /^(topping|món thêm)/iu.test(category.nameVi.normalize("NFC").trim());
}

/**
 * Chia danh mục thành các khung của tờ menu, giữ thứ tự CMS: mọi danh mục tên "Phở …" chung một khung Phở bò (món thêm
 * nằm cuối khung này); danh mục khác mỗi cái một khung. Chưa có danh mục phở → món thêm nằm trong khung cuối.
 */
export function menuBoxes<T extends BoardCategory>(categories: T[]): BoardBox<T>[] {
  const boxes: BoardBox<T>[] = [];
  for (const category of categories.filter((c) => !isExtras(c))) {
    const isPho = /^phở(\s|$)/iu.test(category.nameVi.normalize("NFC").trim());
    const phoBox = boxes.find((box) => box.kind === "pho");
    if (isPho && phoBox) phoBox.categories.push(category);
    else boxes.push({ kind: isPho ? "pho" : "other", categories: [category], extras: [] });
  }
  const extras = categories.filter(isExtras);
  if (extras.length > 0) {
    const home = boxes.find((box) => box.kind === "pho") ?? boxes.at(-1);
    if (home) home.extras = extras;
    else boxes.push({ kind: "other", categories: [], extras });
  }
  return boxes;
}

/** Giá kiểu tờ menu in: 55000 → "55K"; giá lẻ nghìn giữ nguyên chữ số ("12.500"). */
export function boardPrice(vnd: number, max?: number | null): string {
  const short = (n: number) => (n % 1000 === 0 ? `${n / 1000}K` : n.toLocaleString("vi-VN"));
  return max ? `${short(vnd)}–${short(max)}` : short(vnd);
}

/**
 * Trang của cuốn thực đơn trên điện thoại: mỗi danh mục một trang; danh mục ít món (≤ 3, vd. Phở nhỏ) ghép vào trang
 * của danh mục ngay sau để trang không trống.
 */
export function bookPages<T>(categories: T[], size: (category: T) => number): T[][] {
  const pages: T[][] = [];
  let pending: T[] = [];
  for (const category of categories) {
    pending.push(category);
    if (size(category) > 3) {
      pages.push(pending);
      pending = [];
    }
  }
  if (pending.length > 0) pages.push(pending);
  return pages;
}
