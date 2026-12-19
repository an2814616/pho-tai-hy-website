import type { Lang } from "./i18n";

/** Mô tả từ bấy nhiêu chữ trở lên (cộng có ảnh) thì trang món mới đáng để Google lập chỉ mục. */
export const DISH_INDEX_MIN_WORDS = 100;

type DishContent = { descriptionVi: string; descriptionEn: string | null; hasImage: boolean; layout: string };

export function wordCount(text: string): number {
  return text.split(/\s+/).filter((word) => /[\p{L}\p{N}]/u.test(word)).length;
}

/**
 * Trang món có được lập chỉ mục + vào sitemap không. Trang mỏng (một câu mô tả / chưa có ảnh) → noindex để không kéo điểm
 * cả website; viết đủ mô tả trong CMS thì tự mở lại. Xét riêng từng ngôn ngữ. Topping (Thẻ giá) không bao giờ.
 */
export function isDishIndexable(dish: DishContent, lang: Lang): boolean {
  if (dish.layout === "PRICE_TAGS" || !dish.hasImage) return false;
  return wordCount((lang === "vi" ? dish.descriptionVi : dish.descriptionEn) ?? "") >= DISH_INDEX_MIN_WORDS;
}

const words = (text: string) => ` ${text.normalize("NFC").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim()} `;

/**
 * Tiêu đề bài viết có nói về món này không: "Phở Lõi Rùa" ↔ "Lõi Rùa Bò là gì?…". Tên còn một chữ sau khi bỏ "Phở"
 * ("Phở Viên") thì phải khớp cả cụm "phở viên" – tránh trúng "nhân viên".
 */
export function titleMentionsDish(title: string, dishName: string): boolean {
  const full = words(dishName).trim();
  const short = full.replace(/^phở /u, "");
  const key = short.includes(" ") ? short : full;
  return key !== "" && words(title).includes(` ${key} `);
}
