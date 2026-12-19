import { readFile } from "node:fs/promises";
import path from "node:path";
import type { ReactElement } from "react";
import { ImageResponse } from "next/og";
import sharp from "sharp";

export const OG_SIZE = { width: 1200, height: 630 };
export const OG_CONTENT_TYPE = "image/jpeg";

/** Font thương hiệu dạng TTF (next/og không đọc được WOFF2) – cùng bộ font với website, giấy phép OFL trong src/assets/fonts. */
export const OG_BODY = "Be Vietnam Pro";
export const OG_BRAND = "Yeseva One";
const FONTS = [
  { name: OG_BODY, weight: 500, file: "be-vietnam-pro-500.ttf" },
  { name: OG_BODY, weight: 700, file: "be-vietnam-pro-700.ttf" },
  { name: OG_BRAND, weight: 400, file: "yeseva-one.ttf" },
] as const;

async function loadFonts() {
  try {
    return await Promise.all(
      FONTS.map(async ({ name, weight, file }) => ({
        name,
        weight,
        style: "normal" as const,
        data: await readFile(path.join(process.cwd(), "public", "fonts", "og", file)),
      })),
    );
  } catch {
    return undefined; // thiếu file → font mặc định của next/og, ảnh vẫn ra
  }
}

/** Vẽ ảnh chia sẻ 1200×630 rồi nén JPEG: PNG có ảnh chụp nặng ~1MB, một số ứng dụng chat bỏ qua ảnh lớn. */
export async function renderOg(element: ReactElement): Promise<Response> {
  const png = await new ImageResponse(element, { ...OG_SIZE, fonts: await loadFonts() }).arrayBuffer();
  const jpeg = await sharp(Buffer.from(png)).jpeg({ quality: 86, mozjpeg: true }).toBuffer();
  return new Response(new Uint8Array(jpeg), {
    headers: { "Content-Type": OG_CONTENT_TYPE, "Cache-Control": "public, max-age=3600, stale-while-revalidate=86400" },
  });
}
