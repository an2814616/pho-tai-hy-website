import { ui, type Lang } from "@/lib/i18n";
import { OG_BODY, OG_BRAND, renderOg } from "./og-render";

/**
 * Ảnh chia sẻ mặc định (Facebook, Zalo…): nền giấy, viền đỏ thương hiệu, tên quán + câu khẩu hiệu.
 * Không đọc DB.
 */
export function renderOgImage(lang: Lang) {
  const t = ui[lang];
  return renderOg(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        background: "#f7f2ea",
        padding: 40,
        fontFamily: OG_BODY,
      }}
    >
      <div
        style={{
          flex: 1,
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          border: "2px solid #ddd2c2",
          padding: "64px 72px",
        }}
      >
        <div style={{ display: "flex", fontSize: 26, letterSpacing: 6, color: "#a47439", textTransform: "uppercase" }}>
          {lang === "vi" ? "Nhà hàng phở" : "Pho restaurant"}
        </div>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ display: "flex", fontFamily: OG_BRAND, fontSize: 120, color: "#8e1f16", lineHeight: 1.05 }}>
            {t.siteName}
          </div>
          <div style={{ display: "flex", marginTop: 24, fontSize: 40, color: "#5a524b" }}>{t.tagline}</div>
        </div>
        <div style={{ display: "flex", width: 120, height: 6, background: "#8e1f16" }} />
      </div>
    </div>,
  );
}
