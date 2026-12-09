"use client";

import { useEffect, useState } from "react";

/**
 * Số trang "2/6" cho cuốn thực đơn trên điện thoại (`.menu-book` trong MenuBoard) – chỉ để khách biết còn bao nhiêu trang;
 * lật bằng vuốt hoặc bấm tab (không có nút ‹ › để thanh tab đủ chỗ, yêu cầu chủ quán 09/12/2026). Chỉ hiện sau khi có JS. Trang hiện tại tính theo `scrollLeft` (không dùng IntersectionObserver: hiệu ứng lật
 * ghim các trang chồng lên nhau nên trang nào cũng "đang hiện").
 */
export function MenuBookPager({ bookId, label }: { bookId: string; label: string }) {
  const [state, setState] = useState<{ current: number; count: number } | null>(null);

  useEffect(() => {
    const book = document.getElementById(bookId);
    if (!book) return;
    const count = book.querySelectorAll(".menu-page").length;
    // Máy tính: cuốn sổ là `display: contents` (không cuộn ngang) → không hiện.
    if (count < 2 || book.clientWidth === 0) return;
    let frame = 0;
    const update = () => {
      frame = 0;
      const current = Math.min(count - 1, Math.max(0, Math.round(book.scrollLeft / book.clientWidth)));
      setState((prev) => (prev?.current === current ? prev : { current, count }));
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    book.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      book.removeEventListener("scroll", onScroll);
      cancelAnimationFrame(frame);
    };
  }, [bookId]);

  if (!state) return null;

  return (
    <span className="shrink-0 pl-1.5 pr-1 text-sm font-semibold tabular-nums text-ink-soft md:hidden">
      <span className="sr-only">{label} </span>
      {state.current + 1}/{state.count}
    </span>
  );
}
