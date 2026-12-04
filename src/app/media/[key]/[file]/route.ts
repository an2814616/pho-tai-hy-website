import { readVariant, STORAGE_KEY_PATTERN, VARIANT_FILE_PATTERN } from "@/server/media/storage";

/**
 * Phục vụ ảnh đã tải lên: /media/<storageKey>/<400|800|1600|2400>.webp
 * Tên thư mục ngẫu nhiên + file không bao giờ bị ghi đè → cache vĩnh viễn (immutable).
 * Chỉ nhận đúng mẫu tên, không ghép đường dẫn tuỳ ý (chống path traversal).
 */
export async function GET(_request: Request, { params }: RouteContext<"/media/[key]/[file]">) {
  const { key, file } = await params;
  const match = VARIANT_FILE_PATTERN.exec(file);
  if (!STORAGE_KEY_PATTERN.test(key) || !match) {
    return new Response("Not found", { status: 404 });
  }

  const data = await readVariant(key, Number(match[1]));
  if (!data) return new Response("Not found", { status: 404 });

  return new Response(new Uint8Array(data), {
    headers: {
      "Content-Type": "image/webp",
      "Content-Length": String(data.byteLength),
      "Cache-Control": "public, max-age=31536000, immutable",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
