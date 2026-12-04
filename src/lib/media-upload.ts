/**
 * Phía trình duyệt của việc tải nhiều ảnh / cả thư mục lên Thư viện ảnh (BulkUploader):
 * gom file từ ô chọn hoặc kéo-thả thư mục, lọc file không phải ảnh, thu nhỏ ảnh lớn trước khi gửi
 * để mỗi lần gửi luôn dưới giới hạn 10MB của máy chủ (src/server/media/process.ts). Máy chủ vẫn kiểm tra
 * lại nội dung file – phần lọc ở đây chỉ để báo sớm cho người dùng.
 */

/** Kết quả `uploadMediaItem` trả về cho từng ảnh. */
export type UploadResult = { status: "uploaded" | "duplicate" | "error"; message: string };

/** File đã chọn + đường dẫn tương đối (giữ thư mục con, vd. `Hình ảnh/hinh mon an/1.jpg`). */
export type PickedFile = { file: File; path: string };

export const UPLOAD_MAX_BYTES = 10 * 1024 * 1024; // khớp MAX_UPLOAD_BYTES phía máy chủ
const RESIZE_MAX_SIDE = 2400; // khớp bản lớn nhất máy chủ tạo (2400px, cho máy tính màn lớn)
const RESIZE_ABOVE_BYTES = 9 * 1024 * 1024;

const IMAGE_EXTENSIONS = new Set(["jpg", "jpeg", "png", "webp", "avif", "heic", "heif"]);
const SYSTEM_FILE = /^(\.ds_store|thumbs\.db|desktop\.ini)$|^\._/i;

export const ACCEPT_ATTR =
  "image/jpeg,image/png,image/webp,image/avif,image/heic,image/heif,.jpg,.jpeg,.png,.webp,.avif,.heic,.heif";

/** Lỗi do trình duyệt xử lý ảnh – thông báo hiển thị được cho người dùng. */
export class PrepareError extends Error {}

function extension(name: string): string {
  const dot = name.lastIndexOf(".");
  return dot < 0 ? "" : name.slice(dot + 1).toLowerCase();
}

/** Lý do bỏ qua file (file hệ thống, không phải ảnh), hoặc null nếu là ảnh hợp lệ. */
export function skipReason(file: File): string | null {
  if (SYSTEM_FILE.test(file.name)) return "File hệ thống – bỏ qua.";
  const ext = extension(file.name);
  if (!IMAGE_EXTENSIONS.has(ext)) return ext ? `Không phải ảnh (.${ext}) – bỏ qua.` : "Không phải ảnh – bỏ qua.";
  if (file.size === 0) return "File rỗng – bỏ qua.";
  return null;
}

function isHeic(file: File): boolean {
  const ext = extension(file.name);
  return ext === "heic" || ext === "heif" || file.type === "image/heic" || file.type === "image/heif";
}

export function filesFromInput(list: FileList | null): PickedFile[] {
  return Array.from(list ?? []).map((file) => ({ file, path: file.webkitRelativePath || file.name }));
}

function readFile(entry: FileSystemFileEntry): Promise<File> {
  return new Promise((resolve, reject) => entry.file(resolve, reject));
}

async function readDirectory(dir: FileSystemDirectoryEntry): Promise<FileSystemEntry[]> {
  const reader = dir.createReader();
  const all: FileSystemEntry[] = [];
  // readEntries trả từng đợt (~100 mục) – gọi tới khi rỗng.
  for (;;) {
    const batch = await new Promise<FileSystemEntry[]>((resolve, reject) => reader.readEntries(resolve, reject));
    if (batch.length === 0) return all;
    all.push(...batch);
  }
}

async function walk(entry: FileSystemEntry, out: PickedFile[]): Promise<void> {
  if (entry.isFile) {
    const file = await readFile(entry as FileSystemFileEntry);
    out.push({ file, path: entry.fullPath.replace(/^\/+/, "") || file.name });
  } else if (entry.isDirectory) {
    for (const child of await readDirectory(entry as FileSystemDirectoryEntry)) await walk(child, out);
  }
}

/** File (kể cả trong thư mục con) từ một lần kéo-thả. */
export async function filesFromDrop(data: DataTransfer): Promise<PickedFile[]> {
  // Phải lấy entry NGAY (đồng bộ): sau lần await đầu tiên DataTransfer bị trình duyệt xoá rỗng.
  const entries = Array.from(data.items)
    .filter((item) => item.kind === "file")
    .map((item) => item.webkitGetAsEntry?.() ?? null);
  const fallback = Array.from(data.files);
  if (entries.length === 0 || entries.some((entry) => entry === null)) {
    return fallback.map((file) => ({ file, path: file.name }));
  }
  const out: PickedFile[] = [];
  for (const entry of entries) await walk(entry as FileSystemEntry, out);
  return out;
}

function canvasBlob(canvas: HTMLCanvasElement, type: string, quality: number): Promise<Blob | null> {
  return new Promise((resolve) => canvas.toBlob(resolve, type, quality));
}

/**
 * Ảnh cạnh dài > 2400px hoặc nặng > 9MB → vẽ lại cạnh dài 2400px (đã xoay đúng chiều, mất EXIF) rồi gửi bản
 * WebP (JPEG nếu trình duyệt không xuất được WebP). Ảnh nhỏ gửi nguyên file. HEIC gửi nguyên file vì
 * trình duyệt (trừ Safari) không đọc được – máy chủ tự đổi.
 */
export async function prepareForUpload(file: File): Promise<Blob> {
  if (isHeic(file)) {
    if (file.size > UPLOAD_MAX_BYTES) throw new PrepareError("Ảnh HEIC lớn hơn 10MB – hãy xuất sang JPEG.");
    return file;
  }

  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  } catch {
    if (file.size <= UPLOAD_MAX_BYTES) return file; // để máy chủ kiểm tra và báo lỗi cụ thể
    throw new PrepareError("Trình duyệt không đọc được ảnh này (file hỏng hoặc định dạng lạ).");
  }

  try {
    const longSide = Math.max(bitmap.width, bitmap.height);
    if (longSide <= RESIZE_MAX_SIDE && file.size <= RESIZE_ABOVE_BYTES) return file;

    const scale = Math.min(1, RESIZE_MAX_SIDE / longSide);
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new PrepareError("Trình duyệt không thu nhỏ được ảnh.");
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);

    let blob = await canvasBlob(canvas, "image/webp", 0.9);
    if (!blob || blob.type !== "image/webp") blob = await canvasBlob(canvas, "image/jpeg", 0.9);
    if (!blob) throw new PrepareError("Trình duyệt không thu nhỏ được ảnh.");
    return blob;
  } finally {
    bitmap.close();
  }
}
