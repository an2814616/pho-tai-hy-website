/**
 * Các trang công khai có ảnh đầu trang chọn trong CMS (bảng `page_banners`, khoá `page`).
 * Thêm trang mới: thêm khoá ở đây + gọi `PhotoPageHeader` ở trang đó – không cần migration.
 */
export const PAGE_BANNER_PAGES = ["menu", "about", "contact", "news"] as const;
export type PageBannerPage = (typeof PAGE_BANNER_PAGES)[number];

/** Tên trang trong CMS + nhật ký. */
export const PAGE_BANNER_LABELS: Record<PageBannerPage, string> = {
  menu: "Thực đơn",
  about: "Giới thiệu",
  contact: "Liên hệ",
  news: "Tin tức & ưu đãi",
};

/** Tên ô trong form Nội dung website (cũng là khoá trong nhật ký), vd. "bannerMenu". */
export function pageBannerField(page: PageBannerPage): `banner${Capitalize<PageBannerPage>}` {
  return `banner${page.charAt(0).toUpperCase()}${page.slice(1)}` as `banner${Capitalize<PageBannerPage>}`;
}
