import { OG_CONTENT_TYPE, OG_SIZE } from "@/server/seo/og-render";
import { renderPostOgImage } from "@/server/seo/post-og-image";

export const alt = "Phở Tài Hy";
export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;

/** Ảnh chia sẻ riêng của bài: ảnh bìa + tiêu đề (xem renderPostOgImage). */
export default async function PostOpengraphImage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return renderPostOgImage(slug, "vi");
}
