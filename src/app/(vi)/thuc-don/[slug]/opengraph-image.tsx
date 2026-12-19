import { OG_CONTENT_TYPE, OG_SIZE } from "@/server/seo/og-render";
import { renderMenuItemOgImage } from "@/server/seo/item-og-image";

export const alt = "Phở Tài Hy";
export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;

/** Ảnh chia sẻ riêng của món: ảnh món + tên + giá (xem renderMenuItemOgImage). */
export default async function MenuItemOpengraphImage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return renderMenuItemOgImage(slug, "vi");
}
