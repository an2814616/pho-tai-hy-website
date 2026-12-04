import { readFile } from "node:fs/promises";
import path from "node:path";
import { ImageResponse } from "next/og";
import { ui, type Lang } from "@/lib/i18n";
import { getSiteSetting } from "@/server/dal/site";
import { photoDataUrl } from "./item-og-image";
import { OG_SIZE, renderOgImage } from "./og-image";

/** Logo vuông (nền đỏ, chữ PHỞ TÀI HY) dạng data URL; thiếu file → bỏ logo. */
async function logoDataUrl(): Promise<string | null> {
  try {
    const png = await readFile(path.join(process.cwd(), "public", "images", "logo.png"));
    return `data:image/png;base64,${png.toString("base64")}`;
  } catch {
    return null;
  }
}

/**
 * Ảnh chia sẻ link trang chủ / trang chung (Facebook, Zalo…): ảnh đầu trang chọn trong CMS phủ kín khung,
 * dải tối bên trái + logo, tên quán, khẩu hiệu. Chưa chọn ảnh (hoặc đọc ảnh lỗi) → mẫu chữ trên nền giấy.
 */
export async function renderSiteOgImage(lang: Lang) {
  const site = await getSiteSetting();
  const hero = site?.heroImage;
  const [photo, logo] = await Promise.all([
    hero ? photoDataUrl(hero.storageKey, hero.widths, OG_SIZE) : null,
    logoDataUrl(),
  ]);
  if (!photo) return renderOgImage(lang);

  const t = ui[lang];
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", position: "relative", background: "#1d1916" }}>
        {/* eslint-disable-next-line @next/next/no-img-element -- next/og chỉ vẽ được <img> */}
        <img src={photo} width={OG_SIZE.width} height={OG_SIZE.height} alt="" style={{ position: "absolute", top: 0, left: 0 }} />
        <div
          style={{
            position: "absolute",
            top: 0,
            left: 0,
            width: OG_SIZE.width,
            height: OG_SIZE.height,
            display: "flex",
            backgroundImage: "linear-gradient(90deg, rgba(29,25,22,0.94) 0%, rgba(29,25,22,0.82) 50%, rgba(29,25,22,0.15) 85%)",
          }}
        />
        <div
          style={{
            position: "relative",
            display: "flex",
            flexDirection: "column",
            justifyContent: "center",
            padding: "0 72px",
            width: 760,
          }}
        >
          {logo && (
            // eslint-disable-next-line @next/next/no-img-element -- next/og chỉ vẽ được <img>
            <img src={logo} width={150} height={150} alt="" style={{ borderRadius: 8, marginBottom: 36 }} />
          )}
          <div style={{ display: "flex", fontSize: 92, fontWeight: 700, color: "#f7f2ea", lineHeight: 1.05 }}>
            {t.siteName}
          </div>
          <div style={{ display: "flex", marginTop: 20, fontSize: 46, fontWeight: 700, color: "#e3b778" }}>{t.tagline}</div>
          <div style={{ display: "flex", width: 120, height: 6, marginTop: 36, background: "#8e1f16" }} />
        </div>
      </div>
    ),
    OG_SIZE,
  );
}
