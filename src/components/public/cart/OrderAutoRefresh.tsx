"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

/**
 * Trang theo dõi đơn của khách: tải lại trạng thái mỗi `seconds` giây khi tab đang hiện và ngay khi quay lại tab.
 * Chỉ gắn khi đơn còn đang xử lý; không hiện gì.
 */
export function OrderAutoRefresh({ seconds = 20 }: { seconds?: number }) {
  const router = useRouter();

  useEffect(() => {
    const tick = () => {
      if (document.visibilityState === "visible") router.refresh();
    };
    const timer = window.setInterval(tick, seconds * 1000);
    document.addEventListener("visibilitychange", tick);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", tick);
    };
  }, [router, seconds]);

  return null;
}
