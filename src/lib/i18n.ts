export const LANGS = ["vi", "en"] as const;
export type Lang = (typeof LANGS)[number];

/** Chuỗi giao diện cố định (không lưu DB). */
export const ui = {
  vi: {
    siteName: "Phở Tài Hy",
    tagline: "Hương vị phở gia truyền",
    home: "Trang chủ",
    menu: "Thực đơn",
    viewMenu: "Xem thực đơn",
    call: "Gọi",
    zalo: "Zalo",
    directions: "Chỉ đường",
    switchLanguage: "Chuyển ngôn ngữ",
    featured: "Nổi bật",
    soldOut: "Hết món",
    menuCategories: "Danh mục thực đơn",
    noImage: "Chưa có ảnh",
    loading: "Đang tải…",
    emptyMenu: "Thực đơn đang được cập nhật.",
    backToMenu: "Quay lại thực đơn",
    notFoundTitle: "Không tìm thấy trang",
    notFoundBack: "Về trang chủ",
  },
  en: {
    siteName: "Phở Tài Hy",
    tagline: "Traditional family-recipe pho",
    home: "Home",
    menu: "Menu",
    viewMenu: "View menu",
    call: "Call",
    zalo: "Zalo",
    directions: "Directions",
    switchLanguage: "Switch language",
    featured: "Featured",
    soldOut: "Sold out",
    menuCategories: "Menu categories",
    noImage: "No photo yet",
    loading: "Loading…",
    emptyMenu: "Our menu is being updated.",
    backToMenu: "Back to menu",
    notFoundTitle: "Page not found",
    notFoundBack: "Back to home",
  },
} as const satisfies Record<Lang, Record<string, string>>;

export type Dictionary = (typeof ui)[Lang];

/** Lấy bản tiếng Anh nếu có, nếu trống thì dùng bản tiếng Việt. */
export function pick(vi: string, en: string | null | undefined, lang: Lang): string {
  return lang === "en" && en ? en : vi;
}

const viNumber = new Intl.NumberFormat("vi-VN");
const enNumber = new Intl.NumberFormat("en-US");

/** Giá VNĐ: `45.000đ` (vi) / `45,000 VND` (en). */
export function formatPrice(vnd: number, lang: Lang): string {
  return lang === "vi" ? `${viNumber.format(vnd)}đ` : `${enNumber.format(vnd)} VND`;
}

/** Cặp đường dẫn vi ↔ en (xem docs/requirements/SITEMAP.md). */
const ROUTE_PAIRS: ReadonlyArray<readonly [vi: string, en: string]> = [
  ["/thuc-don", "/en/menu"],
  ["/gioi-thieu", "/en/about"],
  ["/tin-tuc", "/en/news"],
  ["/lien-he", "/en/contact"],
  ["/hoi-dap", "/en/faq"],
  ["/chinh-sach-quyen-rieng-tu", "/en/privacy-policy"],
];

export const homePath: Record<Lang, string> = { vi: "/", en: "/en" };

export function menuPath(lang: Lang): string {
  return lang === "vi" ? "/thuc-don" : "/en/menu";
}

/** Trang chi tiết món; slug dùng chung cho cả hai ngôn ngữ. */
export function menuItemPath(lang: Lang, slug: string): string {
  return `${menuPath(lang)}/${encodeURIComponent(slug)}`;
}

/**
 * Đường dẫn tương ứng ở ngôn ngữ kia. Hỗ trợ trang con dùng chung slug
 * (vd. `/thuc-don/pho-tai` ↔ `/en/menu/pho-tai`); không có cặp → trang chủ.
 */
export function counterpartPath(pathname: string, to: Lang): string {
  const from: Lang = to === "vi" ? "en" : "vi";
  const path = pathname.length > 1 ? pathname.replace(/\/+$/, "") : pathname;

  if (path === homePath[from]) return homePath[to];

  for (const pair of ROUTE_PAIRS) {
    const source = from === "vi" ? pair[0] : pair[1];
    const target = to === "vi" ? pair[0] : pair[1];
    if (path === source) return target;
    if (path.startsWith(`${source}/`)) return target + path.slice(source.length);
  }
  return homePath[to];
}
