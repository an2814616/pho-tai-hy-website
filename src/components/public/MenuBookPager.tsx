"use client";

import { useEffect, useState } from "react";

/**
 * "2 / 6" + nút ‹ › cho cuốn thực đơn trên điện thoại (`.menu-book` trong MenuBoard). Chỉ hiện sau khi có JS – không JS
 * khách vẫn vuốt / bấm tab để lật. Trang hiện tại tính theo `scrollLeft` (không dùng IntersectionObserver: hiệu ứng lật
 * ghim các trang chồng lên nhau nên trang nào cũng "đang hiện").
 */
export function MenuBookPager({ bookId, label, prevLabel, nextLabel }: { bookId: string; label: string; prevLabel: string; nextLabel: string }) {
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

  const go = (delta: number) => {
    const book = document.getElementById(bookId);
    if (!book) return;
    const smooth = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    book.scrollBy({ left: delta * book.clientWidth, behavior: smooth ? "smooth" : "auto" });
  };
  const arrow =
    "flex size-11 items-center justify-center text-2xl leading-none text-brand disabled:text-ink/25 active:bg-paper-deep rounded-full";

  return (
    <div className="flex shrink-0 items-center border-l border-brass/60 pl-1 md:hidden">
      <button type="button" onClick={() => go(-1)} disabled={state.current === 0} aria-label={prevLabel} className={arrow}>
        <span aria-hidden="true">‹</span>
      </button>
      <span className="min-w-9 text-center text-sm font-semibold tabular-nums text-ink-soft">
        <span className="sr-only">{label} </span>
        {state.current + 1}/{state.count}
      </span>
      <button type="button" onClick={() => go(1)} disabled={state.current === state.count - 1} aria-label={nextLabel} className={arrow}>
        <span aria-hidden="true">›</span>
      </button>
    </div>
  );
}
