import sharp from "sharp";

export const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;
export const VARIANT_WIDTHS = [400, 800, 1600] as const;
const ALLOWED_FORMATS = new Set(["jpeg", "png", "webp", "avif"]);
const MIN_SIDE = 200;
const MAX_PIXELS = 50_000_000; // chặn ảnh "bom" độ phân giải

export class MediaError extends Error {}

export type ProcessedImage = {
  width: number;
  height: number;
  variants: { width: number; data: Buffer }[];
};

/**
 * Kiểm tra định dạng bằng NỘI DUNG file (không tin đuôi tên / MIME trình duyệt gửi),
 * xoay đúng chiều theo EXIF rồi tạo các bản WebP. sharp mặc định bỏ toàn bộ metadata
 * (EXIF, toạ độ GPS…) khi xuất ảnh.
 */
export async function processImage(input: Buffer): Promise<ProcessedImage> {
  let meta: Awaited<ReturnType<ReturnType<typeof sharp>["metadata"]>>;
  try {
    meta = await sharp(input, { limitInputPixels: MAX_PIXELS }).metadata();
  } catch {
    throw new MediaError("File không phải ảnh hợp lệ hoặc ảnh quá lớn.");
  }
  if (!meta.format || !ALLOWED_FORMATS.has(meta.format)) {
    throw new MediaError(
      meta.format === "heif"
        ? "Ảnh HEIC (iPhone) chưa hỗ trợ. Hãy chọn ảnh JPEG, hoặc đặt Camera → Định dạng → Tương thích nhất."
        : "Chỉ nhận ảnh JPEG, PNG, WebP hoặc AVIF.",
    );
  }

  // Kích thước sau khi xoay theo EXIF (ảnh dọc chụp bằng điện thoại).
  const width = meta.autoOrient?.width ?? meta.width ?? 0;
  const height = meta.autoOrient?.height ?? meta.height ?? 0;
  if (Math.min(width, height) < MIN_SIDE) {
    throw new MediaError(`Ảnh quá nhỏ (tối thiểu ${MIN_SIDE}px mỗi cạnh).`);
  }

  const widths = VARIANT_WIDTHS.filter((w) => w <= width);
  if (widths.length === 0) widths.push(VARIANT_WIDTHS[0]);

  const variants = await Promise.all(
    widths.map(async (w) => ({
      width: w,
      data: await sharp(input, { limitInputPixels: MAX_PIXELS })
        .autoOrient()
        .resize({ width: w, withoutEnlargement: true })
        .webp({ quality: 80 })
        .toBuffer(),
    })),
  );
  return { width, height, variants };
}
