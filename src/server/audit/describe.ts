import { CATEGORY_LAYOUT_LABEL, type CategoryLayout } from "@/lib/menu-layout";
import { formatShopDateTime } from "@/lib/hours";
import { formatPrice } from "@/lib/i18n";
import type { CancelReason, OrderStatus } from "@/generated/prisma/enums";
import { CANCEL_REASON_LABEL } from "@/server/orders/cancel";
import { ORDER_STATUS_LABEL } from "@/server/orders/status";

export type FieldChange = { from: unknown; to: unknown };
export type Changes = Record<string, FieldChange>;

/** Chỉ giữ các trường thật sự thay đổi. */
export function diffFields<T extends Record<string, unknown>>(
  before: T,
  after: Partial<T>,
): Changes {
  const changes: Changes = {};
  for (const key of Object.keys(after) as (keyof T & string)[]) {
    const from = before[key] ?? null;
    const to = after[key] ?? null;
    if (from !== to) changes[key] = { from, to };
  }
  return changes;
}

const LABELS: Record<string, string> = {
  nameVi: "tên",
  nameEn: "tên tiếng Anh",
  slug: "đường dẫn",
  descriptionVi: "mô tả",
  descriptionEn: "mô tả tiếng Anh",
  price: "giá",
  priceMax: "giá cao nhất",
  categoryId: "danh mục",
  isActive: "hiện trên web",
  layout: "kiểu hiển thị",
  isAvailable: "còn món",
  isFeatured: "nổi bật",
  imageId: "ảnh",
  altVi: "chú thích ảnh",
  altEn: "chú thích ảnh tiếng Anh",
  name: "tên quán",
  address: "địa chỉ",
  phone: "số điện thoại",
  zaloPhone: "số Zalo",
  googleMapsUrl: "link bản đồ",
  hoursNoteVi: "ghi chú giờ mở cửa",
  hoursNoteEn: "ghi chú giờ mở cửa tiếng Anh",
  heroTitleVi: "tiêu đề trang chủ",
  heroTitleEn: "tiêu đề trang chủ tiếng Anh",
  heroTextVi: "đoạn giới thiệu trang chủ",
  heroTextEn: "đoạn giới thiệu trang chủ tiếng Anh",
  heroImageId: "ảnh trang chủ",
  heroSlideIds: "ảnh khuôn viên trang chủ",
  heroSlideCaptions: "chú thích ảnh khuôn viên",
  storyTitleVi: "tiêu đề câu chuyện",
  storyTitleEn: "tiêu đề câu chuyện tiếng Anh",
  storyVi: "câu chuyện",
  storyEn: "câu chuyện tiếng Anh",
  storyImageId: "ảnh câu chuyện",
  bannerMenu: "ảnh đầu trang Thực đơn",
  bannerAbout: "ảnh đầu trang Giới thiệu",
  bannerContact: "ảnh đầu trang Liên hệ",
  bannerNews: "ảnh đầu trang Tin tức",
  establishedYear: "năm thành lập",
  facebookUrl: "Facebook",
  instagramUrl: "Instagram",
  tiktokUrl: "TikTok",
  seoDescriptionVi: "mô tả SEO",
  seoDescriptionEn: "mô tả SEO tiếng Anh",
  type: "loại bài",
  titleVi: "tiêu đề",
  titleEn: "tiêu đề tiếng Anh",
  excerptVi: "tóm tắt",
  excerptEn: "tóm tắt tiếng Anh",
  bodyVi: "nội dung",
  bodyEn: "nội dung tiếng Anh",
  coverImageId: "ảnh bìa",
  status: "trạng thái",
  publishedAt: "ngày đăng",
  promoStartsOn: "ngày bắt đầu KM",
  promoEndsOn: "ngày kết thúc KM",
  orderingEnabled: "nhận đơn online",
  deliveryEnabled: "giao tận nơi",
  deliveryNoteVi: "ghi chú giao hàng",
  deliveryNoteEn: "ghi chú giao hàng tiếng Anh",
  latitude: "vĩ độ quán",
  longitude: "kinh độ quán",
  deliveryFeePerKm: "phí giao mỗi km",
  deliveryMaxMeters: "bán kính giao (m)",
  deliveryMinFee: "phí giao tối thiểu",
  freeDeliveryFrom: "miễn phí giao từ",
  surchargeEnabled: "phụ phí",
  surchargeAmount: "số tiền phụ phí",
  surchargeLabelVi: "tên phụ phí",
  surchargeLabelEn: "tên phụ phí tiếng Anh",
  cancelReason: "lý do huỷ",
  autoCancelMinutes: "tự huỷ đơn chưa nhận (phút)",
  googleReviewUrl: "link đánh giá Google",
  bowlImageId: "ảnh tô phở (giải phẫu)",
  bowlTitleVi: "tiêu đề giải phẫu tô phở",
  bowlTitleEn: "tiêu đề giải phẫu tô phở tiếng Anh",
  bowlIntroVi: "lời dẫn giải phẫu tô phở",
  bowlIntroEn: "lời dẫn giải phẫu tô phở tiếng Anh",
  bowlItemId: "món mời ở màn kết",
  bowlParts: "các điểm chạm trên tô phở",
  behindTitleVi: "tiêu đề Đằng sau mỗi tô phở",
  behindTitleEn: "tiêu đề Đằng sau mỗi tô phở tiếng Anh",
  behindMoments: "các khoảnh khắc",
};

const LONG_TEXT = new Set([
  "bowlImageId",
  "bowlItemId",
  "bowlParts",
  "behindMoments",
  "descriptionVi",
  "descriptionEn",
  "imageId",
  "heroTextVi",
  "heroTextEn",
  "heroImageId",
  "heroSlideIds",
  "heroSlideCaptions",
  "storyVi",
  "storyEn",
  "storyImageId",
  "bannerMenu",
  "bannerAbout",
  "bannerContact",
  "bannerNews",
  "seoDescriptionVi",
  "seoDescriptionEn",
  "excerptVi",
  "excerptEn",
  "bodyVi",
  "bodyEn",
  "coverImageId",
  "deliveryNoteVi",
  "deliveryNoteEn",
]);

const MONEY_KEYS = new Set(["price", "priceMax", "deliveryFeePerKm", "deliveryMinFee", "freeDeliveryFrom", "surchargeAmount"]);

function formatValue(key: string, value: unknown, names: Record<string, string>): string {
  if (value === null || value === undefined || value === "") return "(trống)";
  if (MONEY_KEYS.has(key) && typeof value === "number") return formatPrice(value, "vi");
  if (key === "categoryId" && typeof value === "string") return names[value] ?? value;
  if (typeof value === "boolean") return value ? "bật" : "tắt";
  if (key === "publishedAt" && typeof value === "string") return formatShopDateTime(new Date(value), "vi");
  if (key === "status") {
    if (value === "PUBLISHED") return "đã đăng";
    if (value === "DRAFT") return "nháp";
    if (typeof value === "string" && value in ORDER_STATUS_LABEL) return ORDER_STATUS_LABEL[value as OrderStatus];
    return String(value);
  }
  if (key === "cancelReason" && typeof value === "string" && value in CANCEL_REASON_LABEL) {
    return CANCEL_REASON_LABEL[value as CancelReason];
  }
  if (key === "layout" && typeof value === "string" && value in CATEGORY_LAYOUT_LABEL) {
    return CATEGORY_LAYOUT_LABEL[value as CategoryLayout].label;
  }
  if (key === "type") return value === "PROMOTION" ? "khuyến mãi" : value === "NEWS" ? "tin tức" : String(value);
  return String(value);
}

/** "giá 45.000đ → 50.000đ, hiện trên web: bật → tắt, mô tả (đã sửa)". */
export function describeChanges(changes: Changes, categoryNames: Record<string, string> = {}): string {
  return Object.entries(changes)
    .map(([key, { from, to }]) => {
      const label = LABELS[key] ?? key;
      if (LONG_TEXT.has(key)) return `${label} (đã sửa)`;
      return `${label}: ${formatValue(key, from, categoryNames)} → ${formatValue(key, to, categoryNames)}`;
    })
    .join(", ");
}
