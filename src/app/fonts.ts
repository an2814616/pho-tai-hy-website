import localFont from "next/font/local";

/*
 * Font tự host trong src/assets/fonts (giấy phép OFL, file OFL-*.txt đi kèm) – lúc build không cần gọi Google.
 * Mỗi độ đậm là 1 file đã gộp sẵn bộ ký tự latin + tiếng Việt (lấy từ Google Fonts bằng tham số text=, bản không
 * hinting như next/font/google vẫn dùng), bỏ bộ latin-ext thừa → mỗi trang chỉ tải 4–5 file thay vì 12–15.
 * Cách tải lại: scripts/fonts/fetch-fonts.mjs.
 *
 * preload: false – không bắt trình duyệt tải trước mọi file (gồm cả 700/600 chỉ CMS dùng); trình duyệt chỉ tải
 * độ đậm trang thật sự dùng, display: swap hiện chữ ngay bằng font dự phòng đã chỉnh cỡ.
 */

/** Chữ thường: thiết kế cho tiếng Việt, dấu rõ ở cỡ nhỏ. */
export const bodyFont = localFont({
  src: [
    { path: "../assets/fonts/be-vietnam-pro-400.woff2", weight: "400", style: "normal" },
    { path: "../assets/fonts/be-vietnam-pro-500.woff2", weight: "500", style: "normal" },
    { path: "../assets/fonts/be-vietnam-pro-600.woff2", weight: "600", style: "normal" },
    { path: "../assets/fonts/be-vietnam-pro-700.woff2", weight: "700", style: "normal" },
  ],
  variable: "--font-body",
  display: "swap",
  preload: false,
  adjustFontFallback: "Arial",
});

/** Tiêu đề: serif kiểu báo in, có đủ dấu tiếng Việt. Nghiêng chỉ dùng cho chữ "Chưa có ảnh". */
export const headingFont = localFont({
  src: [
    { path: "../assets/fonts/newsreader-400.woff2", weight: "400", style: "normal" },
    { path: "../assets/fonts/newsreader-500.woff2", weight: "500", style: "normal" },
    { path: "../assets/fonts/newsreader-600.woff2", weight: "600", style: "normal" },
    { path: "../assets/fonts/newsreader-italic-400.woff2", weight: "400", style: "italic" },
  ],
  variable: "--font-heading",
  display: "swap",
  preload: false,
  adjustFontFallback: "Times New Roman",
});

/** Chữ thương hiệu: chỉ cho khung đỏ "Phở Tài Hy" và khẩu hiệu (serif đậm kiểu biển hiệu, 13 KB). */
export const brandFont = localFont({
  src: [{ path: "../assets/fonts/yeseva-one-400.woff2", weight: "400", style: "normal" }],
  variable: "--font-brand-face",
  display: "swap",
  preload: false,
  adjustFontFallback: "Times New Roman",
});

/** Tiêu đề khung trang Thực đơn: chữ đứng, đậm, hẹp như tờ menu in (14 KB, chỉ trang Thực đơn dùng nên chỉ ở đó tải). */
export const menuFont = localFont({
  src: [{ path: "../assets/fonts/anton-400.woff2", weight: "400", style: "normal" }],
  variable: "--font-menu-face",
  display: "swap",
  preload: false,
  adjustFontFallback: "Arial",
});

export const fontVariables = `${bodyFont.variable} ${headingFont.variable} ${brandFont.variable} ${menuFont.variable}`;
