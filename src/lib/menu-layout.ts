/** Kiểu hiển thị danh mục chọn trong CMS (khớp enum `MenuCategoryLayout` trong Prisma). Thứ tự = thứ tự trong form CMS. */
export const CATEGORY_LAYOUTS = ["AUTO", "PRICE_TAGS", "LIST", "CARDS", "SHOWCASE"] as const;
export type CategoryLayout = (typeof CATEGORY_LAYOUTS)[number];

/**
 * Nhãn + giải thích trong form danh mục ở CMS. Trang Thực đơn trình bày theo tờ menu in (19/12/2026): enum giữ nguyên
 * (không migration), nhãn đổi theo chỗ danh mục nằm trên tờ.
 */
export const CATEGORY_LAYOUT_LABEL: Record<CategoryLayout, { label: string; hint: string }> = {
  AUTO: {
    label: "Khung riêng",
    hint: "Một khung viền đỏ, tên danh mục chen giữa viền trên (vd. Phở truyền thống, Phở thố đá).",
  },
  PRICE_TAGS: {
    label: "Thẻ giá (topping)",
    hint: "Một cột trong khung Món gọi thêm, giá có nhãn “+30” (vd. Topping thêm). Trang riêng của từng món không đưa lên Google.",
  },
  LIST: {
    label: "Món gọi thêm",
    hint: "Một cột trong khung Món gọi thêm, giá thường; món có chữ “thêm” trong tên hiện nhãn “+10”, món 0đ hiện “Miễn phí” (vd. Súp & ăn kèm).",
  },
  CARDS: {
    label: "Dải nước uống",
    hint: "Dải cuối tờ: tên danh mục chữ đỏ to bên trái, món xếp 2 cột (vd. Nước uống).",
  },
  SHOWCASE: { label: "Khung riêng (kiểu cũ)", hint: "Hiện giống Khung riêng." },
};

type SheetCategory = { layout: CategoryLayout; nameVi: string };

/** Tờ thực đơn: các khung riêng (theo thứ tự CMS) → khung Món gọi thêm (mỗi danh mục một cột) → dải nước uống. */
export type MenuSheet<T> = { boxes: T[]; extras: T[]; drinks: T[] };

/** Cột của khung Món gọi thêm: kiểu Thẻ giá / Món gọi thêm, hoặc tên bắt đầu bằng "Topping" / "Món thêm". */
export function isExtras(category: SheetCategory): boolean {
  return (
    category.layout === "PRICE_TAGS" ||
    category.layout === "LIST" ||
    /^(topping|món thêm)/iu.test(category.nameVi.normalize("NFC").trim())
  );
}

/** Chia danh mục theo chỗ nằm trên tờ menu, giữ thứ tự CMS trong từng phần. */
export function menuSheet<T extends SheetCategory>(categories: T[]): MenuSheet<T> {
  const sheet: MenuSheet<T> = { boxes: [], extras: [], drinks: [] };
  for (const category of categories) {
    if (category.layout === "CARDS") sheet.drinks.push(category);
    else if (isExtras(category)) sheet.extras.push(category);
    else sheet.boxes.push(category);
  }
  return sheet;
}

/** Giá kiểu tờ menu in (đơn vị 1.000đ): 55000 → "55"; giá lẻ nghìn 12500 → "12,5"; nhiều giá → "55–65". */
export function sheetPrice(vnd: number, max?: number | null): string {
  const short = (n: number) => (n % 1000 === 0 ? String(n / 1000) : String(n / 1000).replace(".", ","));
  return max ? `${short(vnd)}–${short(max)}` : short(vnd);
}

const ADD_ON = /^thêm\s+|\s+thêm$/iu;

/** Món gọi kèm vào tô ("Thêm tái", "Bánh phở thêm") → hiện nhãn "+10" thay cho giá thường. */
export function isAddOn(nameVi: string): boolean {
  return ADD_ON.test(nameVi.normalize("NFC").trim());
}

/** "Thêm Tái" → "Tái", "Bánh phở thêm" → "Bánh phở": nhãn đã có dấu "+" nên bỏ chữ "thêm". */
export function addOnName(name: string): string {
  return name.normalize("NFC").trim().replace(ADD_ON, "") || name;
}

/** Loại thịt dùng để ghép gợi ý (mặt 2 tờ menu in): tên tiếng Việt + tiếng Anh. */
export const GUIDE_MEATS = [
  { vi: "Tái", en: "Rare beef" },
  { vi: "Nạm", en: "Flank" },
  { vi: "Gầu", en: "Brisket" },
  { vi: "Gân", en: "Tendon" },
  { vi: "Viên", en: "Meatballs" },
] as const;

export type GuideMeat = (typeof GUIDE_MEATS)[number];

/** Mọi cách chọn `k` loại thịt, theo thứ tự trong danh sách (Tái · Nạm, Tái · Gầu, …). */
export function combinations<T>(list: readonly T[], k: number): T[][] {
  if (k === 0) return [[]];
  return list.flatMap((head, index) => combinations(list.slice(index + 1), k - 1).map((rest) => [head, ...rest]));
}

/** Giá cho phần "Gợi ý chọn thịt" – lấy từ món cùng tên trong CMS; thiếu món nào thì phần đó ẩn. */
export type MeatGuidePrices = {
  small: number | null;
  one: number | null;
  two: number | null;
  three: number | null;
  /** "Phở 3 món" trong danh mục có chữ "thố đá" */
  threeStone: number | null;
};

type GuideCategory = { nameVi: string; items: { nameVi: string; price: number }[] };

const norm = (s: string) => s.normalize("NFC").trim().toLowerCase().replace(/\s+/gu, " ");

export function meatGuidePrices(categories: GuideCategory[]): MeatGuidePrices {
  const isStone = (category: GuideCategory) => norm(category.nameVi).includes("thố đá");
  const find = (names: string[], stone: boolean) => {
    for (const category of categories) {
      if (isStone(category) !== stone) continue;
      const item = category.items.find((i) => names.includes(norm(i.nameVi)));
      if (item) return item.price;
    }
    return null;
  };
  return {
    small: find(["phở tô nhỏ", "phở nhỏ"], false),
    one: find(["phở 1 món"], false),
    two: find(["phở 2 món"], false),
    three: find(["phở 3 món"], false),
    threeStone: find(["phở 3 món"], true),
  };
}
