"use client";

import { useEffect, useRef, type ReactNode } from "react";

/** Header luôn hiện khi còn trong khoảng này tính từ đầu trang (= chiều cao header h-16). */
const TOP_ZONE_PX = 64;
/** Phải cuộn liên tục cùng hướng quá ngưỡng này mới ẩn / hiện – tránh giật khi iOS nảy ở đầu / cuối trang. */
const THRESHOLD_PX = 10;
/** Một khung hình dịch hơn mức này = nhảy neo / phím Home-End (không phải vuốt) → giữ nguyên trạng thái. */
const JUMP_PX = 400;

/**
 * `<header>` tự ẩn khi cuộn xuống, hiện lại khi cuộn lên – **chỉ dưới md** (điện thoại).
 * Ẩn bằng `transform` (CSS trong globals.css, theo `html[data-header="hidden"]`) nên không đổi chiều cao,
 * không nhảy bố cục; phần dính bên dưới (`.below-header`) và neo (`.anchor-below-header`) đọc cùng cờ đó.
 * Không ẩn khi menu ☰ đang mở (`aria-expanded="true"`) hoặc focus bàn phím nằm trong header.
 */
export function ScrollHeader({ className, children }: { className: string; children: ReactNode }) {
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    const root = document.documentElement;
    const header = ref.current;
    const mobile = window.matchMedia("(max-width: 767.98px)");
    let lastY = window.scrollY;
    let travel = 0;
    let hidden = false;
    let frame = 0;

    const setHidden = (value: boolean) => {
      if (value === hidden) return;
      hidden = value;
      if (value) root.dataset.header = "hidden";
      else delete root.dataset.header;
    };
    const locked = () =>
      !header || header.contains(document.activeElement) || header.querySelector('[aria-expanded="true"]') !== null;

    const update = () => {
      frame = 0;
      const max = Math.max(0, root.scrollHeight - window.innerHeight);
      const y = Math.min(Math.max(window.scrollY, 0), max); // bỏ phần nảy âm / quá đáy của iOS
      const delta = y - lastY;
      lastY = y;
      if (!mobile.matches || y <= TOP_ZONE_PX || locked()) {
        travel = 0;
        setHidden(false);
        return;
      }
      if (Math.abs(delta) > JUMP_PX) {
        travel = 0;
        return;
      }
      if (delta === 0) return;
      if (Math.sign(delta) !== Math.sign(travel)) travel = 0;
      travel += delta;
      if (travel > THRESHOLD_PX) setHidden(true);
      else if (travel < -THRESHOLD_PX) setHidden(false);
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    const show = () => {
      travel = 0;
      setHidden(false);
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    mobile.addEventListener("change", show);
    header?.addEventListener("focusin", show);
    return () => {
      window.removeEventListener("scroll", onScroll);
      mobile.removeEventListener("change", show);
      header?.removeEventListener("focusin", show);
      if (frame) cancelAnimationFrame(frame);
      delete root.dataset.header;
    };
  }, []);

  return (
    <header ref={ref} className={className}>
      {children}
    </header>
  );
}
