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
    heroGallery: "Ảnh quán",
    slidePrev: "Ảnh trước",
    slideNext: "Ảnh tiếp",
    slideGoTo: "Xem ảnh",
    slidePause: "Dừng tự chuyển ảnh",
    slidePlay: "Tự chuyển ảnh",
    call: "Gọi",
    zalo: "Zalo",
    directions: "Chỉ đường",
    switchLanguage: "Chuyển ngôn ngữ",
    featured: "Nổi bật",
    otherDishes: "Các món khác",
    dishPartsLabel: "Thành phần",
    priceInCategory: "Mức giá trong danh mục",
    viewDishDetail: "Xem chi tiết món",
    switchDishHint: "đổi món",
    dishOne: "món",
    dishMany: "món",
    soldOut: "Hết món",
    menuCategories: "Danh mục thực đơn",
    menuSearchLabel: "Tìm món",
    menuSearchPlaceholder: "Tìm món: phở tái, gầu, súp…",
    menuSearchClear: "Xoá ô tìm",
    menuSearchResults: "Tìm thấy {n} món",
    menuSearchEmpty: "Không thấy món “{q}”. Anh/chị gọi quán hỏi nhé.",
    menuSearchAsk: "Gọi quán",
    bookPage: "Trang",
    noImage: "Chưa có ảnh",
    loading: "Đang tải…",
    emptyMenu: "Thực đơn đang được cập nhật.",
    backToMenu: "Quay lại thực đơn",
    openNav: "Mở menu",
    closeNav: "Đóng menu",
    mainNav: "Điều hướng chính",
    skipToContent: "Bỏ qua đến nội dung",
    address: "Địa chỉ",
    phone: "Điện thoại",
    openingHours: "Giờ mở cửa",
    today: "Hôm nay",
    openNow: "Đang mở cửa",
    closedNow: "Đã đóng cửa",
    contact: "Liên hệ",
    contactIntro: "Gọi, nhắn Zalo hoặc chỉ đường tới quán.",
    weeklyHours: "Giờ mở cửa trong tuần",
    upcomingChanges: "Ngày nghỉ & đổi giờ sắp tới",
    closedAllDay: "Nghỉ cả ngày",
    zaloChat: "Nhắn Zalo",
    callNow: "Gọi",
    callToOrder: "Gọi đặt món",
    preOrder: "Đặt trước",
    zaloPreOrder: "Nhắn Zalo đặt trước",
    about: "Giới thiệu",
    since: "Từ năm",
    signatureDishes: "Món nên thử",
    viewFullMenu: "Xem toàn bộ thực đơn",
    readOurStory: "Đọc câu chuyện của quán",
    visitUs: "Ghé quán",
    campusPhotos: "Không gian quán",
    openInMaps: "Mở bản đồ",
    visitInvite: "Mời anh chị ghé quán thưởng thức tô phở nóng.",
    followUs: "Theo dõi quán",
    printedMenu: "Thực đơn",
    status: "Tình trạng",
    news: "Tin tức",
    newsAndOffers: "Tin tức & khuyến mãi",
    newsIntro: "Món mới, ưu đãi và thông báo từ quán.",
    currentOffers: "Khuyến mãi",
    latestNews: "Tin mới",
    promotion: "Khuyến mãi",
    offerEnded: "Chương trình này đã kết thúc.",
    validUntil: "Đến hết",
    validFrom: "Từ",
    startsSoon: "Sắp diễn ra",
    noPosts: "Chưa có bài viết nào.",
    noPostsHint: "Theo dõi quán để biết sớm món mới và ưu đãi.",
    readMore: "Đọc tiếp",
    allNews: "Tất cả tin tức",
    allRightsReserved: "Bảo lưu mọi quyền.",
    notFoundTitle: "Không tìm thấy trang",
    notFoundBack: "Về trang chủ",
    faq: "Hỏi đáp",
    faqTitle: "Câu hỏi thường gặp",
    faqIntro: "Những điều khách hay hỏi trước khi ghé quán.",
    privacy: "Chính sách quyền riêng tư",
    lastUpdated: "Cập nhật lần cuối",
    stillHaveQuestions: "Còn thắc mắc? Gọi hoặc nhắn Zalo cho quán.",
    addToCart: "Thêm",
    addToCartLong: "Thêm vào giỏ",
    relatedDishes: "Món cùng loại",
    soldOutNote: "Món này tạm hết – mời anh chị chọn món khác bên dưới.",
    addToCartFor: "Thêm vào giỏ:",
    decreaseQty: "Bớt một",
    increaseQty: "Thêm một",
    inCart: "trong giỏ",
    cart: "Giỏ hàng",
    viewCart: "Xem giỏ",
    optionsTitle: "Chọn thêm cho món",
    optionPickOne: "Chọn 1",
    optionPickUpTo: "Chọn tối đa {n}",
    optionAny: "Chọn tuỳ ý",
    optionSoldOut: "Hết",
    quantity: "Số lượng",
    closeSheet: "Đóng",
    inCartCount: "Đã có {n} phần trong giỏ",
    cartFull: "Giỏ đã đủ số dòng – hãy đặt bớt hoặc gộp món.",
    cartItems: "món",
    subtotal: "Tạm tính",
  },
  en: {
    siteName: "Phở Tài Hy",
    tagline: "Traditional family-recipe pho",
    home: "Home",
    menu: "Menu",
    viewMenu: "View menu",
    heroGallery: "Photos of the restaurant",
    slidePrev: "Previous photo",
    slideNext: "Next photo",
    slideGoTo: "Show photo",
    slidePause: "Pause slideshow",
    slidePlay: "Play slideshow",
    call: "Call",
    zalo: "Zalo",
    directions: "Directions",
    switchLanguage: "Switch language",
    featured: "Featured",
    otherDishes: "More dishes",
    dishPartsLabel: "What's in it",
    priceInCategory: "Price within this section",
    viewDishDetail: "View dish",
    switchDishHint: "switch dish",
    dishOne: "dish",
    dishMany: "dishes",
    soldOut: "Sold out",
    menuCategories: "Menu categories",
    menuSearchLabel: "Search dishes",
    menuSearchPlaceholder: "Search: pho, brisket, soup…",
    menuSearchClear: "Clear search",
    menuSearchResults: "{n} dishes found",
    menuSearchEmpty: "No dish matches “{q}”. Give us a call and ask.",
    menuSearchAsk: "Call us",
    bookPage: "Page",
    noImage: "No photo yet",
    loading: "Loading…",
    emptyMenu: "Our menu is being updated.",
    backToMenu: "Back to menu",
    openNav: "Open menu",
    closeNav: "Close menu",
    mainNav: "Main navigation",
    skipToContent: "Skip to content",
    address: "Address",
    phone: "Phone",
    openingHours: "Opening hours",
    today: "Today",
    openNow: "Open now",
    closedNow: "Closed now",
    contact: "Contact",
    contactIntro: "Call, message us on Zalo or get directions.",
    weeklyHours: "Weekly opening hours",
    upcomingChanges: "Upcoming closures & changed hours",
    closedAllDay: "Closed all day",
    zaloChat: "Message on Zalo",
    callNow: "Call",
    callToOrder: "Call to order",
    preOrder: "Pre-order",
    zaloPreOrder: "Message to pre-order",
    about: "About",
    since: "Since",
    signatureDishes: "Signature dishes",
    viewFullMenu: "See the full menu",
    readOurStory: "Read our story",
    visitUs: "Visit us",
    campusPhotos: "Inside the shop",
    openInMaps: "Open in Maps",
    visitInvite: "Drop by for a hot bowl of phở.",
    followUs: "Follow us",
    printedMenu: "Menu",
    status: "Status",
    news: "News",
    newsAndOffers: "News & offers",
    newsIntro: "New dishes, offers and announcements from the restaurant.",
    currentOffers: "Offers",
    latestNews: "Latest news",
    promotion: "Offer",
    offerEnded: "This offer has ended.",
    validUntil: "Until",
    validFrom: "From",
    startsSoon: "Coming soon",
    noPosts: "No posts yet.",
    noPostsHint: "Follow us to hear first about new dishes and offers.",
    readMore: "Read more",
    allNews: "All news",
    allRightsReserved: "All rights reserved.",
    notFoundTitle: "Page not found",
    notFoundBack: "Back to home",
    faq: "FAQ",
    faqTitle: "Frequently asked questions",
    faqIntro: "What guests often ask before visiting.",
    privacy: "Privacy policy",
    lastUpdated: "Last updated",
    stillHaveQuestions: "Still have a question? Call or message us on Zalo.",
    addToCart: "Add",
    addToCartLong: "Add to cart",
    relatedDishes: "More from this category",
    soldOutNote: "This dish is sold out for now – try another one below.",
    addToCartFor: "Add to cart:",
    decreaseQty: "Remove one",
    increaseQty: "Add one",
    inCart: "in cart",
    cart: "Cart",
    viewCart: "View cart",
    optionsTitle: "Customise your dish",
    optionPickOne: "Choose 1",
    optionPickUpTo: "Choose up to {n}",
    optionAny: "Choose any",
    optionSoldOut: "Sold out",
    quantity: "Quantity",
    closeSheet: "Close",
    inCartCount: "{n} in your cart",
    cartFull: "Your cart has too many lines – please order or combine some first.",
    cartItems: "items",
    subtotal: "Subtotal",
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
  ["/gio-hang", "/en/cart"],
  ["/dat-hang", "/en/order"],
];

/**
 * Bản tiếng Anh đang tạm ẩn (đánh giá UI/UX 21/11/2026: trang lẫn hai thứ tiếng tệ hơn không có bản EN) cho tới khi
 * dịch xong Thực đơn, Liên hệ, Hỏi đáp. `false`: ẩn nút VI/EN ở các trang tiếng Việt, `/en` gắn `noindex`,
 * sitemap và hreflang chỉ còn tiếng Việt. Các trang `/en` vẫn mở được bằng link trực tiếp. Dịch xong → đổi thành `true`.
 */
export const ENGLISH_ENABLED = false;

/** `alternates` hreflang vi ↔ en cho metadata trang; bản EN đang ẩn → không khai báo. */
export function langAlternates(vi: string, en: string) {
  return ENGLISH_ENABLED ? { languages: { vi, en } } : undefined;
}

export const homePath: Record<Lang, string> = { vi: "/", en: "/en" };

export function menuPath(lang: Lang): string {
  return lang === "vi" ? "/thuc-don" : "/en/menu";
}

export function newsPath(lang: Lang): string {
  return lang === "vi" ? "/tin-tuc" : "/en/news";
}

/** Trang chi tiết bài; slug dùng chung cho cả hai ngôn ngữ. */
export function postPath(lang: Lang, slug: string): string {
  return `${newsPath(lang)}/${encodeURIComponent(slug)}`;
}

export function aboutPath(lang: Lang): string {
  return lang === "vi" ? "/gioi-thieu" : "/en/about";
}

export function faqPath(lang: Lang): string {
  return lang === "vi" ? "/hoi-dap" : "/en/faq";
}

export function privacyPath(lang: Lang): string {
  return lang === "vi" ? "/chinh-sach-quyen-rieng-tu" : "/en/privacy-policy";
}

/** Giỏ hàng & gửi đơn (ADR 0002). */
export function cartPath(lang: Lang): string {
  return lang === "vi" ? "/gio-hang" : "/en/cart";
}

/** Trang xác nhận đơn theo mã (công khai, không hiện dữ liệu khách). */
export function orderPath(lang: Lang, code: string): string {
  return `${lang === "vi" ? "/dat-hang" : "/en/order"}/${encodeURIComponent(code)}`;
}

export function contactPath(lang: Lang): string {
  return lang === "vi" ? "/lien-he" : "/en/contact";
}

export type NavItem = { href: string; label: string };

/** Mục điều hướng chính (header + menu di động). Thêm trang mới vào đây khi trang đó xong. */
export function mainNavItems(lang: Lang): NavItem[] {
  const t = ui[lang];
  return [
    { href: homePath[lang], label: t.home },
    { href: menuPath(lang), label: t.menu },
    { href: newsPath(lang), label: t.news },
    { href: aboutPath(lang), label: t.about },
    { href: contactPath(lang), label: t.contact },
  ];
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
