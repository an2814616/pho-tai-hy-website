import { ui, type Lang } from "@/lib/i18n";
import { getSiteSetting } from "@/server/dal/site";
import { photoDataUrl } from "./item-og-image";
import { renderOgImage } from "./og-image";
import { OG_BODY, OG_BRAND, OG_SIZE, renderOg } from "./og-render";

/**
 * Ảnh chia sẻ link trang chủ / trang chung (Facebook, Zalo…) – giống phần đầu trang chủ: ảnh lớn trang chủ (CMS) phủ kín,
 * tối dần bên trái, biển đỏ tên quán + khẩu hiệu. Đổi ảnh lớn trong CMS thì ảnh chia sẻ đổi theo.
 * Chưa chọn ảnh (hoặc đọc ảnh lỗi) → mẫu chữ trên nền giấy.
 */
export async function renderSiteOgImage(lang: Lang) {
  const hero = (await getSiteSetting())?.heroImage;
  const photo = hero ? await photoDataUrl(hero.storageKey, hero.widths, OG_SIZE) : null;
  if (!photo) return renderOgImage(lang);

  const t = ui[lang];
  return renderOg(
    <div style={{ width: "100%", height: "100%", display: "flex", position: "relative", background: "#1d1916", fontFamily: OG_BODY }}>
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
          backgroundImage:
            "linear-gradient(90deg, rgba(29,25,22,0.95) 0%, rgba(29,25,22,0.88) 42%, rgba(29,25,22,0.3) 74%, rgba(29,25,22,0.05) 100%)",
        }}
      />
      <div style={{ position: "relative", display: "flex", flexDirection: "column", alignItems: "flex-start", justifyContent: "center", paddingLeft: 68 }}>
        <div
          style={{
            display: "flex",
            padding: "14px 36px 22px",
            borderRadius: 12,
            background: "#8e1f16",
            fontFamily: OG_BRAND,
            fontSize: 92,
            lineHeight: 1.15,
            color: "#f7f2ea",
            whiteSpace: "nowrap",
          }}
        >
          {t.siteName}
        </div>
        <div style={{ display: "flex", marginTop: 36, fontSize: 58, fontWeight: 700, color: "#f7f2ea", whiteSpace: "nowrap" }}>{t.tagline}</div>
        <div style={{ display: "flex", width: 120, height: 5, marginTop: 30, background: "#e9c99b" }} />
      </div>
    </div>,
  );
}
