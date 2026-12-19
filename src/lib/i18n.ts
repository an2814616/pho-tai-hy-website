export const LANGS = ["vi", "en"] as const;
export type Lang = (typeof LANGS)[number];

/** Chuỗi giao diện cố định (không lưu DB). */
export const ui = {
  vi: {
    siteName: "Phở Tài Hy",
    tagline: "Bò Tươi Mỗi Ngày",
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
    menuTitle: "Thực đơn phở bò Cần Thơ",
    brothStory: "Nước dùng ninh hàng giờ bằng xương ống.",
    menuSections: "Mục thực đơn",
    hotline: "Hotline",
    priceUnit: "Đơn vị giá: 1.000đ",
    extrasBox: "Món gọi thêm",
    free: "Miễn phí",
    guideTitle: "Gợi ý chọn thịt cho tô phở",
    guideTab: "Gợi ý chọn thịt",
    guideSmall: "Tô nhỏ",
    guideOne: "1 món",
    guidePickOne: "Khách chọn 1 trong các loại thịt trên",
    guideTwo: "Phở 2 món",
    guideThree: "Phở 3 món",
    guideBowl: "Tô sành",
    guideStone: "Thố đá",
    guideStoneNote: "Thời gian ra món thố đá có thể lâu hơn 5–10 phút tùy vào lượng khách.",
    soldOut: "Hết món",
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
    openEveryDay: "Mở cửa tất cả các ngày",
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
    preOrder: "Nhắn Zalo",
    zaloPreOrder: "Nhắn Zalo đặt trước",
    about: "Giới thiệu",
    since: "Từ năm",
    signatureDishes: "Món nên thử",
    viewFullMenu: "Xem toàn bộ thực đơn",
    readOurStory: "Đọc câu chuyện của quán",
    bowlKicker: "Chạm để khám phá",
    bowlTitle: "Giải phẫu tô phở",
    bowlIntro: "Một tô Phở Thập Cẩm có những gì? Khám phá từng phần trước khi ghé quán.",
    bowlProgress: "Đã khám phá",
    bowlHint: "Chạm vào một chấm sáng trên tô để bắt đầu.",
    bowlPart: "Khám phá",
    bowlNext: "Phần tiếp",
    bowlPrev: "Phần trước",
    bowlOverview: "Xem cả tô",
    bowlFoundIn: "Có trong",
    bowlAllFound: "Đủ cả tô rồi! Giờ chỉ còn thiếu nước dùng.",
    bowlPour: "Chan nước dùng",
    bowlReadyTitle: "Tô phở nóng hổi đã sẵn sàng",
    bowlReadyText: "Ghé quán để thưởng thức tô thật nhé.",
    bowlViewDish: "Xem món",
    bowlReplay: "Chơi lại",
    bowlOpen: "Chơi: Giải phẫu tô phở",
    bowlDismiss: "Ẩn nút trò chơi",
    soldOutToday: "Hôm nay hết",
    behindKicker: "Một ngày ở quán",
    behindTitle: "Đằng sau mỗi tô phở",
    reviewOnGoogle: "Đánh giá quán trên Google",
    visitUs: "Ghé quán",
    campusPhotos: "Không gian quán",
    spaceKicker: "Mời bạn ghé vào",
    pausePhotos: "Tạm dừng chuyển ảnh",
    playPhotos: "Tiếp tục chuyển ảnh",
    photo: "Ảnh",
    viewDish: "Xem món",
    prevPhoto: "Ảnh trước",
    nextPhoto: "Ảnh sau",
    prevItem: "Tin trước",
    nextItem: "Tin tiếp theo",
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
    dishArticles: "Đọc thêm về món này",
    postDishes: "Ăn thử tại quán",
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
    tagline: "Fresh Beef Every Day",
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
    menuTitle: "Beef pho menu in Can Tho",
    brothStory: "Broth simmered for hours from marrow bones.",
    menuSections: "Menu sections",
    hotline: "Hotline",
    priceUnit: "Prices in thousands of VND",
    extrasBox: "Add-ons & sides",
    free: "Free",
    guideTitle: "Pick the meats for your pho",
    guideTab: "Pick your meats",
    guideSmall: "Small bowl",
    guideOne: "1 meat",
    guidePickOne: "Choose one of the meats above",
    guideTwo: "Pho with 2 meats",
    guideThree: "Pho with 3 meats",
    guideBowl: "Bowl",
    guideStone: "Stone pot",
    guideStoneNote: "Stone-pot bowls may take 5–10 minutes longer when we are busy.",
    soldOut: "Sold out",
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
    openEveryDay: "Open every day",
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
    preOrder: "Zalo us",
    zaloPreOrder: "Message to pre-order",
    about: "About",
    since: "Since",
    signatureDishes: "Signature dishes",
    viewFullMenu: "See the full menu",
    readOurStory: "Read our story",
    bowlKicker: "Tap to explore",
    bowlTitle: "Anatomy of a bowl of pho",
    bowlIntro: "What goes into a bowl of combination pho? Explore it piece by piece before you visit.",
    bowlProgress: "Explored",
    bowlHint: "Tap a glowing dot on the bowl to start.",
    bowlPart: "Explore",
    bowlNext: "Next part",
    bowlPrev: "Previous part",
    bowlOverview: "Whole bowl",
    bowlFoundIn: "Try it in",
    bowlAllFound: "That's the whole bowl! Only the broth is missing.",
    bowlPour: "Pour the broth",
    bowlReadyTitle: "Your steaming bowl is ready",
    bowlReadyText: "Come by and enjoy the real one.",
    bowlViewDish: "See dish",
    bowlReplay: "Play again",
    bowlOpen: "Play: Anatomy of a bowl of pho",
    bowlDismiss: "Hide game button",
    soldOutToday: "Sold out today",
    behindKicker: "A day at the shop",
    behindTitle: "Behind every bowl",
    reviewOnGoogle: "Review us on Google",
    visitUs: "Visit us",
    campusPhotos: "Inside the shop",
    spaceKicker: "Come on in",
    pausePhotos: "Pause slideshow",
    playPhotos: "Play slideshow",
    photo: "Photo",
    viewDish: "View dish",
    prevPhoto: "Previous photo",
    nextPhoto: "Next photo",
    prevItem: "Previous post",
    nextItem: "Next post",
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
    dishArticles: "Read more about this dish",
    postDishes: "Try it at our shop",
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
export function formatPrice(vnd: number, lang: Lang, max?: number | null): string {
  if (max) return `${formatPrice(vnd, lang)} – ${formatPrice(max, lang)}`;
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
 * Bật/tắt bản tiếng Anh. Từng tạm ẩn 21/11/2026 (trang lẫn hai thứ tiếng), bật lại 04/12/2026 theo yêu cầu anh Tài.
 * `true`: nút VI/EN ở mọi trang, `/en` được lập chỉ mục, sitemap + hreflang có cả vi/en.
 * `false`: ẩn nút VI/EN ở các trang tiếng Việt, `/en` gắn `noindex`, sitemap và hreflang chỉ còn tiếng Việt.
 */
export const ENGLISH_ENABLED = true;

/** `alternates` cho metadata trang: canonical của chính trang + hreflang vi ↔ en (bản EN đang ẩn → không khai báo). */
export function langAlternates(lang: Lang, vi: string, en: string) {
  return { canonical: lang === "vi" ? vi : en, ...(ENGLISH_ENABLED ? { languages: { vi, en } } : {}) };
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
