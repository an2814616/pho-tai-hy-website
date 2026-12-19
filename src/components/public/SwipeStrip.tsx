"use client";

import { useRef, type ReactNode } from "react";

/**
 * Dải thẻ vuốt ngang trên điện thoại (scroll-snap, thẻ sau ló mép để khách biết còn) + nút ‹ › lướt từng thẻ.
 * Từ `sm` trở lên thành lưới như cũ (2 cột, `lg` 3 cột) và ẩn nút. Không JS vẫn vuốt được.
 * `children` là các `<li>` (thẻ dựng sẵn ở máy chủ).
 */
export function SwipeStrip({
  children,
  label,
  prevLabel,
  nextLabel,
}: {
  children: ReactNode;
  label: string;
  prevLabel: string;
  nextLabel: string;
}) {
  const listRef = useRef<HTMLUListElement>(null);

  const go = (delta: number) => {
    const list = listRef.current;
    const first = list?.firstElementChild as HTMLElement | null;
    if (!list || !first) return;
    const step = first.offsetWidth + 16; // khớp gap-4
    list.scrollBy({ left: delta * step, behavior: "smooth" });
  };

  const arrow =
    "flex size-11 items-center justify-center rounded-full bg-card text-2xl leading-none text-paper shadow-card ring-1 ring-paper/15 transition-colors hover:bg-paper/15 active:bg-paper/15 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brass-light";

  return (
    <div>
      <ul
        ref={listRef}
        aria-label={label}
        className="-mx-4 flex snap-x snap-mandatory gap-4 overflow-x-auto scroll-px-4 px-4 pb-2 [scrollbar-width:none] sm:mx-0 sm:grid sm:grid-cols-2 sm:overflow-visible sm:px-0 sm:pb-0 md:gap-8 lg:grid-cols-3 [&::-webkit-scrollbar]:hidden [&>li]:w-[82%] [&>li]:shrink-0 [&>li]:snap-start sm:[&>li]:w-auto"
      >
        {children}
      </ul>
      <div className="mt-3 flex justify-end gap-2 sm:hidden">
        <button type="button" onClick={() => go(-1)} aria-label={prevLabel} className={arrow}>
          <span aria-hidden="true">‹</span>
        </button>
        <button type="button" onClick={() => go(1)} aria-label={nextLabel} className={arrow}>
          <span aria-hidden="true">›</span>
        </button>
      </div>
    </div>
  );
}
