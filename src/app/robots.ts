import type { MetadataRoute } from "next";
import { absoluteUrl, IS_STAGING } from "@/lib/site-url";

/** Cho phép website công khai; chặn CMS và API (CMS còn có `noindex`). Bản staging chặn toàn bộ. */
export default function robots(): MetadataRoute.Robots {
  if (IS_STAGING) return { rules: { userAgent: "*", disallow: "/" } };
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/admin", "/api"] },
    sitemap: absoluteUrl("/sitemap.xml"),
  };
}
