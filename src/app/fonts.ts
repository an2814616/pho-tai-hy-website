import { Be_Vietnam_Pro, Newsreader } from "next/font/google";

/** Chữ thường: thiết kế cho tiếng Việt, dấu rõ ở cỡ nhỏ. Tự host lúc build (không gọi Google khi khách xem). */
export const bodyFont = Be_Vietnam_Pro({
  subsets: ["latin", "vietnamese"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-body",
  display: "swap",
});

/** Tiêu đề: serif kiểu báo in, có đủ dấu tiếng Việt. */
export const headingFont = Newsreader({
  subsets: ["latin", "vietnamese"],
  weight: ["400", "500", "600"],
  style: ["normal", "italic"],
  variable: "--font-heading",
  display: "swap",
});

export const fontVariables = `${bodyFont.variable} ${headingFont.variable}`;
