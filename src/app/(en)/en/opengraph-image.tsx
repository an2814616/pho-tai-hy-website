import { OG_SIZE } from "@/server/seo/og-image";
import { renderSiteOgImage } from "@/server/seo/site-og-image";

export const alt = "Phở Tài Hy – Fresh Beef Every Day";
export const size = OG_SIZE;
export const contentType = "image/png";

/** Ảnh đầu trang (CMS) + logo + tên quán + khẩu hiệu – xem renderSiteOgImage. */
export default async function OpengraphImage() {
  return renderSiteOgImage("en");
}
