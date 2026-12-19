import type { Lang } from "./i18n";
import { metaText, parsePostBody } from "./post-body";

/** Mô tả ngắn hơn mức này thì nối thêm đoạn đầu của bài. */
const MIN_DESCRIPTION = 70;
/** Tiêu đề dài hơn mức này thì bỏ đuôi "| Phở Tài Hy" để Google không cắt mất phần chính. */
const MAX_TITLE_WITH_SUFFIX = 50;

/** Bài có bản ngôn ngữ này không. Bản Anh cần cả tiêu đề lẫn nội dung; thiếu → trang /en hiện tiếng Việt nên noindex. */
export function postHasLang(post: { titleEn: string | null; bodyEn: string | null }, lang: Lang): boolean {
  return lang === "vi" || Boolean(post.titleEn?.trim() && post.bodyEn?.trim());
}

/** Mô tả cho Google: tóm tắt của bài; tóm tắt quá ngắn → nối đoạn văn đầu tiên. */
export function postDescription(excerpt: string, body: string, title: string): string {
  const summary = excerpt.trim();
  if (summary.length >= MIN_DESCRIPTION) return metaText(summary);
  const first = parsePostBody(body, title).find((block) => block.kind === "paragraph" && block.text.trim() !== summary);
  if (!first || first.kind !== "paragraph") return metaText(summary);
  return metaText(`${summary}${summary === "" || /[.!?…:]$/.test(summary) ? "" : "."} ${first.text}`);
}

export function postTitle(title: string): string | { absolute: string } {
  return title.length > MAX_TITLE_WITH_SUFFIX ? { absolute: title } : title;
}
