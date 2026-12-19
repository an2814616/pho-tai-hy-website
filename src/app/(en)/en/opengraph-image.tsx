import { OG_CONTENT_TYPE, OG_SIZE } from "@/server/seo/og-render";
import { renderSiteOgImage } from "@/server/seo/site-og-image";

export const alt = "Phở Tài Hy – Fresh Beef Every Day";
export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;

/** Ảnh lớn trang chủ (CMS) + tên quán + khẩu hiệu – xem renderSiteOgImage. */
export default async function OpengraphImage() {
  return renderSiteOgImage("en");
}
