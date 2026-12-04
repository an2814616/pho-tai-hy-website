/** Dữ liệu ảnh đủ để hiển thị (dùng được ở cả server lẫn client). */
export type MediaImage = {
  storageKey: string;
  widths: number[];
  width: number;
  height: number;
  altVi: string;
  altEn: string | null;
};

export const MEDIA_ROUTE = "/media";

/** Số ảnh khuôn viên thêm tối đa trong chuỗi ảnh trang chủ (không tính ảnh lớn). */
export const MAX_HERO_SLIDES = 10;

/** Chữ trên ảnh khuôn viên, vd. "Ô tô đậu thoải mái" – ngắn để đọc được trên điện thoại (CMS + Zod). */
export const HERO_CAPTION_MAX = 60;

export function mediaUrl(storageKey: string, width: number): string {
  return `${MEDIA_ROUTE}/${storageKey}/${width}.webp`;
}

/**
 * Giá trị `sizes` cho ảnh rộng hết màn hình **trên điện thoại** – cố ý khai nhỏ hơn 100vw.
 * Điện thoại màn 3x (390–430px) với "100vw" sẽ chọn bản 1600 (ảnh trang chủ ~200KB, LCP 2,9s trên 4G chậm);
 * khai 62vw thì 430 × 0,62 × 3 ≈ 800 → lấy bản 800 (~57KB), ảnh vẫn nét ~2x – mắt thường không phân biệt với ảnh chụp.
 * Máy 1x/2x vẫn chọn đúng như trước. Dùng: sizes={`(min-width: 768px) 480px, ${PHONE_FULL_WIDTH}`}.
 */
export const PHONE_FULL_WIDTH = "62vw";

/** srcset "…/400.webp 400w, …/800.webp 800w" – mô tả bằng chiều rộng thật (ảnh nhỏ không bị phóng to). */
export function mediaSrcSet(image: Pick<MediaImage, "storageKey" | "widths" | "width">): string {
  return image.widths
    .map((w) => `${mediaUrl(image.storageKey, w)} ${Math.min(w, image.width)}w`)
    .join(", ");
}

/** Bản mặc định: cỡ 800 nếu có, không thì cỡ lớn nhất. */
export function mediaDefaultSrc(image: Pick<MediaImage, "storageKey" | "widths">): string {
  const width = image.widths.includes(800) ? 800 : Math.max(...image.widths);
  return mediaUrl(image.storageKey, width);
}
