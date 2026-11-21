"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { MenuCategoryNav } from "./MenuCategoryNav";

export type BookPage = { slug: string; name: string; content: ReactNode };
type Labels = { categories: string; prev: string; next: string; page: string; swipeHint: string };
/** Lượt lật đang chạy: `next` = trang cũ lật sang trái để lộ trang mới; `prev` = trang mới lật từ trái về phủ trang cũ. */
type Turn = { from: number; to: number; dir: "next" | "prev" };

/** Vuốt ngang tối thiểu (px), phải ngang rõ ràng (|dx| ≥ 1.5·|dy|) và nhanh (≤ 800 ms) – không lẫn với cuộn dọc. */
const SWIPE_MIN_PX = 56;
const SWIPE_MAX_MS = 800;
/** Lưới an toàn nếu `animationend` không tới (tab ẩn, trình duyệt bỏ animation). Dài hơn animation 0.5s trong CSS. */
const TURN_FALLBACK_MS = 900;

/**
 * Trang Thực đơn dạng cuốn sách: mỗi danh mục một trang, mỗi lúc hiện một trang.
 * Lật bằng vuốt ngang, nút ‹ ›, tab danh mục (mục lục) hoặc phím ← →. Địa chỉ giữ `#slug` của trang đang mở
 * (`replaceState` – không thêm lịch sử) nên link `/thuc-don#slug` mở thẳng trang đó.
 * Hiệu ứng lật 3D nằm trong globals.css (`.menu-book-*`); giảm chuyển động → chỉ mờ dần.
 * Máy chủ vẫn render đủ mọi trang (SEO); không JS → `<noscript>` hiện tất cả trang liền nhau như cũ.
 */
export function MenuBook({ pages, labels }: { pages: BookPage[]; labels: Labels }) {
  const [current, setCurrent] = useState(0);
  const [turn, setTurn] = useState<Turn | null>(null);
  const currentRef = useRef(0);
  const bookRef = useRef<HTMLDivElement>(null);
  const slugKey = pages.map((page) => page.slug).join("\n");
  const slugs = useMemo(() => slugKey.split("\n"), [slugKey]);
  const count = slugs.length;

  /** Đưa đầu cuốn sách vào tầm nhìn (ngay dưới thanh tab) nếu đang cuộn quá xuống – không cuộn khi đã thấy đầu trang. */
  const revealTop = useCallback(() => {
    const book = bookRef.current;
    if (!book) return;
    const margin = parseFloat(getComputedStyle(book).scrollMarginTop) || 0;
    if (book.getBoundingClientRect().top < margin - 1) book.scrollIntoView({ block: "start" });
  }, []);

  const goTo = useCallback(
    (index: number) => {
      const from = currentRef.current;
      if (index < 0 || index >= count || index === from) return;
      currentRef.current = index;
      revealTop();
      setCurrent(index);
      setTurn({ from, to: index, dir: index > from ? "next" : "prev" });
      window.history.replaceState(window.history.state, "", `#${encodeURIComponent(slugs[index])}`);
    },
    [count, slugs, revealTop],
  );

  // Mở đúng trang theo `#slug` (lúc vào trang, nút "quay lại danh mục" ở trang chi tiết món, đổi hash tay).
  useEffect(() => {
    const sync = () => {
      const slug = decodeURIComponent(window.location.hash.slice(1));
      const index = slugs.indexOf(slug);
      if (index < 0) return;
      if (index !== currentRef.current) {
        currentRef.current = index;
        setTurn(null);
        setCurrent(index);
      }
      requestAnimationFrame(() => bookRef.current?.scrollIntoView({ block: "start" }));
    };
    const frame = requestAnimationFrame(sync);
    window.addEventListener("hashchange", sync);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("hashchange", sync);
    };
  }, [slugs]);

  // Vuốt ngang trên trang sách. Listener passive – không chặn cuộn dọc; bỏ qua cử chỉ trong bảng chọn topping (<dialog>).
  useEffect(() => {
    const book = bookRef.current;
    if (!book) return;
    let start: { x: number; y: number; t: number } | null = null;
    const onStart = (event: TouchEvent) => {
      const target = event.target as Element | null;
      start =
        event.touches.length === 1 && !target?.closest("dialog, input, textarea, select")
          ? { x: event.touches[0].clientX, y: event.touches[0].clientY, t: event.timeStamp }
          : null;
    };
    const onEnd = (event: TouchEvent) => {
      const begin = start;
      start = null;
      const touch = event.changedTouches[0];
      if (!begin || !touch) return;
      const dx = touch.clientX - begin.x;
      const dy = touch.clientY - begin.y;
      if (Math.abs(dx) < SWIPE_MIN_PX || Math.abs(dx) < Math.abs(dy) * 1.5 || event.timeStamp - begin.t > SWIPE_MAX_MS) {
        return;
      }
      goTo(currentRef.current + (dx < 0 ? 1 : -1));
    };
    const onCancel = () => {
      start = null;
    };
    book.addEventListener("touchstart", onStart, { passive: true });
    book.addEventListener("touchend", onEnd, { passive: true });
    book.addEventListener("touchcancel", onCancel, { passive: true });
    return () => {
      book.removeEventListener("touchstart", onStart);
      book.removeEventListener("touchend", onEnd);
      book.removeEventListener("touchcancel", onCancel);
    };
  }, [goTo]);

  // Phím ← → (máy tính). Không bắt khi đang gõ chữ hoặc đang mở hộp thoại.
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
      if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
      const target = event.target as Element | null;
      if (target?.closest("input, textarea, select, [contenteditable='true'], dialog") || document.querySelector("dialog[open]")) {
        return;
      }
      goTo(currentRef.current + (event.key === "ArrowRight" ? 1 : -1));
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [goTo]);

  useEffect(() => {
    if (!turn) return;
    const timer = window.setTimeout(() => setTurn(null), TURN_FALLBACK_MS);
    return () => window.clearTimeout(timer);
  }, [turn]);

  // Trang nằm trong luồng (quyết định chiều cao) và trang đang lật đè lên trên.
  const flowIndex = turn ? (turn.dir === "next" ? turn.to : turn.from) : current;
  const turningIndex = turn ? (turn.dir === "next" ? turn.from : turn.to) : -1;
  const pageText = (index: number) => `${labels.page} ${index + 1} / ${count}`;

  return (
    <>
      <noscript>
        <style>{".menu-book-page[hidden]{display:block!important}.menu-book-pager{display:none!important}"}</style>
      </noscript>

      <MenuCategoryNav
        label={labels.categories}
        categories={pages.map(({ slug, name }) => ({ slug, name }))}
        active={slugs[current] ?? null}
        onSelect={(slug) => goTo(slugs.indexOf(slug))}
      />

      <div ref={bookRef} className="menu-book anchor-below-header relative scroll-mt-36 rounded-lg ring-1 ring-line">
        {pages.map((page, index) => {
          const turning = index === turningIndex;
          return (
            <section
              key={page.slug}
              id={page.slug}
              aria-label={`${page.name} · ${pageText(index)}`}
              hidden={index !== flowIndex && !turning}
              inert={turning}
              // Chỉ animation lật của chính trang (không phải `.reveal` của thẻ món bên trong) mới kết thúc lượt lật.
              onAnimationEnd={turning ? (event) => event.target === event.currentTarget && setTurn(null) : undefined}
              className={`menu-book-page paper-grain rounded-lg bg-paper px-3 pb-6 pt-5 sm:px-5 md:px-8 md:pb-10 md:pt-8 ${
                turning
                  ? `absolute inset-x-0 top-0 z-10 max-h-svh overflow-hidden ${
                      turn?.dir === "next" ? "menu-book-turn-out" : "menu-book-turn-in"
                    }`
                  : "relative"
              }`}
            >
              {page.content}
            </section>
          );
        })}
      </div>

      <BookPager current={current} pages={pages} labels={labels} pageText={pageText(current)} onGo={goTo} />
      <p aria-live="polite" className="sr-only">
        {`${pages[current]?.name ?? ""} · ${pageText(current)}`}
      </p>
    </>
  );
}

/** Thanh dưới cuốn sách: [‹ danh mục trước] Trang n / N [danh mục sau ›]. Ở trang đầu/cuối giữ chỗ trống cho cân. */
function BookPager({
  current,
  pages,
  labels,
  pageText,
  onGo,
}: {
  current: number;
  pages: BookPage[];
  labels: Labels;
  pageText: string;
  onGo: (index: number) => void;
}) {
  const prev = pages[current - 1];
  const next = pages[current + 1];
  const button =
    "flex min-h-11 min-w-0 items-center gap-1.5 rounded-full border px-3.5 text-sm font-medium shadow-card transition-[background-color,border-color,scale] duration-150 active:scale-95 md:px-5";

  return (
    <div className="menu-book-pager mt-6 mb-4">
      <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2">
        <div className="flex min-w-0 justify-start">
          {prev && (
            <button
              type="button"
              onClick={() => onGo(current - 1)}
              aria-label={`${labels.prev}: ${prev.name}`}
              className={`${button} border-paper/25 bg-paper/5 text-paper hover:border-paper/50`}
            >
              <span aria-hidden="true" className="text-lg leading-none">‹</span>
              <span className="truncate">{prev.name}</span>
            </button>
          )}
        </div>
        <p className="text-center text-xs font-semibold uppercase tracking-[0.14em] whitespace-nowrap text-brass-light tabular-nums">
          {pageText}
        </p>
        <div className="flex min-w-0 justify-end">
          {next && (
            <button
              type="button"
              onClick={() => onGo(current + 1)}
              aria-label={`${labels.next}: ${next.name}`}
              className={`${button} border-brand bg-brand text-paper hover:border-brand-dark hover:bg-brand-dark`}
            >
              <span className="truncate">{next.name}</span>
              <span aria-hidden="true" className="text-lg leading-none">›</span>
            </button>
          )}
        </div>
      </div>
      {pages.length > 1 && <p className="mt-3 text-center text-xs text-paper/65 md:hidden">{labels.swipeHint}</p>}
    </div>
  );
}
