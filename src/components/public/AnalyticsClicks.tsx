"use client";

import { useEffect } from "react";
import { track, type AnalyticsEvent } from "@/lib/analytics";

/** Link liên hệ → tên sự kiện. Bản đồ: link Chỉ đường (Google Maps) ở thanh đáy, trang chủ, Liên hệ, footer… */
function eventFor(href: string): AnalyticsEvent | null {
  if (href.startsWith("tel:")) return "goi";
  if (/^https:\/\/zalo\.me\//.test(href)) return "zalo";
  if (/^https:\/\/(g\.page\/r\/|search\.google\.com\/local\/writereview)/.test(href)) return "danh-gia-google";
  if (/^https:\/\/(www\.)?google\.[a-z.]+\/maps|^https:\/\/maps\.app\.goo\.gl\/|^https:\/\/goo\.gl\/maps\//.test(href)) {
    return "chi-duong";
  }
  return null;
}

/**
 * Một bộ nghe chung cho cả site: bấm link Gọi / Zalo / Chỉ đường ở bất kỳ đâu → ghi sự kiện kèm trang đang xem
 * và chữ trên nút (vd. Zalo "Đặt trước" ngoài giờ). Link thêm sau này cũng tự được đếm, không phải gắn từng nút.
 */
export function AnalyticsClicks() {
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      const link = (e.target as Element | null)?.closest?.("a[href]");
      if (!(link instanceof HTMLAnchorElement)) return;
      const event = eventFor(link.getAttribute("href") ?? "");
      if (!event) return;
      const label = (link.textContent ?? "").replace(/\s+/g, " ").trim().slice(0, 40);
      track(event, { trang: window.location.pathname, nut: label });
    };
    document.addEventListener("click", onClick, { capture: true });
    return () => document.removeEventListener("click", onClick, { capture: true });
  }, []);
  return null;
}
