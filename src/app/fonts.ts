import { Be_Vietnam_Pro, Newsreader } from "next/font/google";

/*
 * preload: false – next/font mặc định bắt trình duyệt tải trước MỌI file (mọi độ đậm × bộ ký tự, cả 700 chỉ CMS dùng)
 * trước khi vẽ trang. Tắt đi thì trình duyệt chỉ tải đúng file trang cần (theo unicode-range); display: swap vẫn
 * hiện chữ ngay bằng font dự phòng đã chỉnh cỡ. Đo 4G chậm, 390px: trang chủ font 281→186KB, FCP 1,6→0,9 giây.
 */

/** Chữ thường: thiết kế cho tiếng Việt, dấu rõ ở cỡ nhỏ. Tự host lúc build (không gọi Google khi khách xem). */
export const bodyFont = Be_Vietnam_Pro({
  subsets: ["latin", "vietnamese"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-body",
  display: "swap",
  preload: false,
});

/**
 * Tiêu đề: serif kiểu báo in, có đủ dấu tiếng Việt.
 * Bản "variable" (không khai `weight`): 1 file chứa mọi độ đậm 400–600 cho mỗi bộ ký tự, thay vì 1 file / độ đậm
 * → ít file font hơn, nhẹ hơn trên 4G (bước tối ưu font, 15/11/2026).
 */
export const headingFont = Newsreader({
  subsets: ["latin", "vietnamese"],
  style: ["normal", "italic"],
  variable: "--font-heading",
  display: "swap",
  preload: false,
});

export const fontVariables = `${bodyFont.variable} ${headingFont.variable}`;
