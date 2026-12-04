"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

/**
 * Tải lại dữ liệu trang (server component) mỗi `seconds` giây khi tab đang hiện, và ngay khi quay lại tab.
 * Không tải lại khi người dùng đang gõ / chọn trong một ô nhập.
 */
export function AutoRefresh({ seconds = 15 }: { seconds?: number }) {
  const router = useRouter();

  useEffect(() => {
    const busy = () => {
      const el = document.activeElement;
      return el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement || el instanceof HTMLSelectElement;
    };
    const tick = () => {
      if (document.visibilityState === "visible" && !busy()) router.refresh();
    };
    const timer = window.setInterval(tick, seconds * 1000);
    const onVisible = () => {
      if (document.visibilityState === "visible") tick();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [router, seconds]);

  return (
    <p className="text-xs text-stone-500" aria-live="off">
      Tự cập nhật mỗi {seconds} giây.
    </p>
  );
}
