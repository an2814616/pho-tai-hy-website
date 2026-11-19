import heicConvert from "heic-convert";
import sharp from "sharp";

export const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;
export const VARIANT_WIDTHS = [400, 800, 1600, 2400] as const;
const ALLOWED_FORMATS = new Set(["jpeg", "png", "webp", "avif"]);
const MIN_SIDE = 200;
const MAX_PIXELS = 50_000_000; // chặn ảnh "bom" độ phân giải

export class MediaError extends Error {}

type Metadata = Awaited<ReturnType<ReturnType<typeof sharp>["metadata"]>>;

/** Ảnh đã kiểm tra xong, chưa tạo bản WebP (để kiểm tra trùng trước khi tốn công nén). */
export type PreparedImage = { input: Buffer; width: number; height: number };

export type ProcessedImage = {
  width: number;
  height: number;
  variants: { width: number; data: Buffer }[];
};

async function readMetadata(input: Buffer): Promise<Metadata> {
  try {
    return await sharp(input, { limitInputPixels: MAX_PIXELS }).metadata();
  } catch {
    throw new MediaError("File không phải ảnh hợp lệ hoặc ảnh quá lớn.");
  }
}

/**
 * Ảnh HEIC (iPhone): sharp bản dựng sẵn chỉ đọc được AVIF trong họ HEIF, nên đổi HEIC → JPEG bằng
 * heic-convert (libheif chạy WebAssembly). Kích thước đã được sharp đọc từ phần đầu file và kiểm tra
 * MAX_PIXELS TRƯỚC khi giải mã. Ảnh ra đã xoay đúng chiều và không còn EXIF/GPS.
 */
async function heicToJpeg(input: Buffer): Promise<Buffer> {
  try {
    const out = await heicConvert({ buffer: input, format: "JPEG", quality: 0.92 });
    return Buffer.from(out);
  } catch {
    throw new MediaError("Không đọc được ảnh HEIC này. Hãy xuất ảnh sang JPEG rồi tải lại.");
  }
}

/**
 * Kiểm tra định dạng bằng NỘI DUNG file (không tin đuôi tên / MIME trình duyệt gửi), đổi HEIC → JPEG,
 * và lấy kích thước sau khi xoay theo EXIF (ảnh dọc chụp bằng điện thoại).
 */
export async function prepareImage(original: Buffer): Promise<PreparedImage> {
  let input = original;
  let meta = await readMetadata(input);
  if (meta.format === "heif" && meta.compression === "hevc") {
    if ((meta.width ?? 0) * (meta.height ?? 0) > MAX_PIXELS) {
      throw new MediaError("File không phải ảnh hợp lệ hoặc ảnh quá lớn.");
    }
    input = await heicToJpeg(input);
    meta = await readMetadata(input);
  }
  if (!meta.format || !ALLOWED_FORMATS.has(meta.format)) {
    throw new MediaError("Chỉ nhận ảnh JPEG, PNG, WebP, AVIF hoặc HEIC.");
  }

  const width = meta.autoOrient?.width ?? meta.width ?? 0;
  const height = meta.autoOrient?.height ?? meta.height ?? 0;
  if (Math.min(width, height) < MIN_SIDE) {
    throw new MediaError(`Ảnh quá nhỏ (tối thiểu ${MIN_SIDE}px mỗi cạnh).`);
  }
  return { input, width, height };
}

/** Xoay đúng chiều theo EXIF rồi tạo các bản WebP. sharp mặc định bỏ toàn bộ metadata (EXIF, GPS…). */
export async function makeVariants({ input, width, height }: PreparedImage): Promise<ProcessedImage> {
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
