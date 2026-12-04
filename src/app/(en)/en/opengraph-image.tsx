import { OG_SIZE, renderOgImage } from "@/server/seo/og-image";

export const alt = "Phở Tài Hy – Traditional family-recipe pho";
export const size = OG_SIZE;
export const contentType = "image/png";

export default function OpengraphImage() {
  return renderOgImage("en");
}
