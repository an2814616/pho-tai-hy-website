import { ImageResponse } from "next/og";
import sharp from "sharp";
import { formatPrice, pick, ui, type Lang } from "@/lib/i18n";
import { getPublicMenuItem } from "@/server/dal/menu";
import { readVariant } from "@/server/media/storage";
import { OG_SIZE, renderOgImage } from "./og-image";

/** Ảnh món chiếm nửa trái ảnh chia sẻ (600 × 630). */
export const OG_PHOTO = { width: 600, height: 630 };

/**
 * Ảnh chia sẻ riêng cho từng món (link món gửi qua Zalo / Facebook): ảnh món bên trái, tên + giá + tên quán bên phải.
 * next/og không đọc được WebP → lấy bản 800px đã lưu, sharp cắt 600×630 và chuyển JPEG (data URL).
 * Món không có / ẩn → ảnh chia sẻ mặc định của quán. Món chưa có ảnh → nửa trái nền đỏ biển hiệu.
 */
export async function renderMenuItemOgImage(slug: string, lang: Lang) {
  const item = await getPublicMenuItem(slug);
  if (!item) return renderOgImage(lang);

  const t = ui[lang];
  const name = pick(item.nameVi, item.nameEn, lang);
  const category = pick(item.category.nameVi, item.category.nameEn, lang);
  const photo = item.image ? await photoDataUrl(item.image.storageKey, item.image.widths) : null;

  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", background: "#f7f2ea" }}>
        {photo ? (
          // eslint-disable-next-line @next/next/no-img-element -- next/og chỉ vẽ được <img>
          <img src={photo} width={OG_PHOTO.width} height={OG_PHOTO.height} alt="" style={{ objectFit: "cover" }} />
        ) : (
          <div style={{ width: OG_PHOTO.width, height: OG_PHOTO.height, display: "flex", background: "#8e1f16" }} />
        )}
        <div
          style={{
            flex: 1,
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
            padding: "64px 56px",
          }}
        >
          <div style={{ display: "flex", fontSize: 24, letterSpacing: 4, color: "#7d5626", textTransform: "uppercase" }}>
            {category}
          </div>
          <div style={{ display: "flex", flexDirection: "column" }}>
            <div style={{ display: "flex", fontSize: name.length > 18 ? 58 : 72, fontWeight: 700, color: "#1d1916", lineHeight: 1.1 }}>
              {name}
            </div>
            <div style={{ display: "flex", marginTop: 24, fontSize: 56, fontWeight: 700, color: "#8e1f16" }}>
              {formatPrice(item.price, lang, item.priceMax)}
            </div>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
            <div style={{ display: "flex", width: 56, height: 5, background: "#8e1f16" }} />
            <div style={{ display: "flex", fontSize: 32, color: "#5a524b" }}>{t.siteName}</div>
          </div>
        </div>
      </div>
    ),
    OG_SIZE,
  );
}

export async function photoDataUrl(
  storageKey: string,
  widths: number[],
  size: { width: number; height: number } = OG_PHOTO,
): Promise<string | null> {
  // Bản nhỏ nhất đủ nét cho khung (≥ 800px, hoặc ≥ bề ngang khung), không có thì bản lớn nhất.
  const min = Math.max(800, size.width);
  const width = [...widths].sort((a, b) => a - b).find((w) => w >= min) ?? Math.max(...widths);
  const source = await readVariant(storageKey, width);
  if (!source) return null;
  try {
    const jpeg = await sharp(source).resize(size.width, size.height, { fit: "cover" }).jpeg({ quality: 82 }).toBuffer();
    return `data:image/jpeg;base64,${jpeg.toString("base64")}`;
  } catch {
    return null;
  }
}
