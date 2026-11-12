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

export function mediaUrl(storageKey: string, width: number): string {
  return `${MEDIA_ROUTE}/${storageKey}/${width}.webp`;
}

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
