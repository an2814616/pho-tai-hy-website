import type { MetadataRoute } from "next";
import { absoluteUrl } from "@/lib/site-url";

/** Cho phép website công khai; chặn CMS và API (CMS còn có `noindex`). */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/admin", "/api"] },
    sitemap: absoluteUrl("/sitemap.xml"),
  };
}
