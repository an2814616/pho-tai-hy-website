import { ImageResponse } from "next/og";
import { ui, type Lang } from "@/lib/i18n";

export const OG_SIZE = { width: 1200, height: 630 };

/**
 * Ảnh chia sẻ mặc định (Facebook, Zalo…): nền giấy, viền đỏ thương hiệu, tên quán + câu khẩu hiệu.
 * Ảnh tĩnh tạo lúc build – không đọc DB, không tải font ngoài (dùng font mặc định của next/og).
 */
export function renderOgImage(lang: Lang) {
  const t = ui[lang];
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          background: "#f7f2ea",
          padding: 40,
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
            <div style={{ display: "flex", fontSize: 120, fontWeight: 700, color: "#8e1f16", lineHeight: 1.05 }}>
              {t.siteName}
            </div>
            <div style={{ display: "flex", marginTop: 24, fontSize: 40, color: "#5a524b" }}>{t.tagline}</div>
          </div>
          <div style={{ display: "flex", width: 120, height: 6, background: "#8e1f16" }} />
        </div>
      </div>
    ),
    OG_SIZE,
  );
}
