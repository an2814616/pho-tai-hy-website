"use client";

import { useCallback, useEffect, useRef, useState } from "react";

export type CampusSlide = {
  src: string;
  srcSet: string;
  alt: string;
  width: number;
  height: number;
  caption: string | null;
};

/** Mỗi ảnh đứng bao lâu trước khi tự chuyển (khớp lời dặn trong CMS "tự chuyển mỗi 5 giây"). */
const AUTOPLAY_MS = 5000;

/**
 * Ảnh không gian quán: dải vuốt ngang (scroll-snap – vuốt tay vẫn mượt, không JS cũng xem được), thêm:
 * - tự trượt mỗi 5 giây, quay về ảnh đầu khi hết; dừng khi khách đang chạm / rê chuột / focus, khi tab ẩn,
 *   và không tự trượt nếu máy bật "giảm chuyển động";
 * - nút ‹ › hai bên để lướt;
 * - chú thích (CMS) đè lên đáy ảnh trên nền tối, vd. "Ô tô đậu thoải mái".
 */
export function CampusCarousel({
  slides,
  label,
  prevLabel,
  nextLabel,
}: {
  slides: CampusSlide[];
  label: string;
  prevLabel: string;
  nextLabel: string;
}) {
  const listRef = useRef<HTMLUListElement>(null);
  const [paused, setPaused] = useState(false);
  const many = slides.length > 1;

  /** Ảnh đang ở mép trái dải (theo vị trí cuộn thật – khách vuốt tay cũng tính đúng). */
  const currentIndex = useCallback(() => {
    const list = listRef.current;
    if (!list) return 0;
    const items = [...list.children] as HTMLElement[];
    const left = list.scrollLeft;
    let best = 0;
    items.forEach((item, i) => {
      if (Math.abs(item.offsetLeft - list.offsetLeft - left) < Math.abs(items[best].offsetLeft - list.offsetLeft - left)) {
        best = i;
      }
    });
    return best;
  }, []);

  const go = useCallback(
    (delta: number) => {
      const list = listRef.current;
      if (!list) return;
      const items = [...list.children] as HTMLElement[];
      const atEnd = list.scrollLeft + list.clientWidth >= list.scrollWidth - 4;
      let next = currentIndex() + delta;
      if (delta > 0 && atEnd) next = 0; // hết ảnh → quay về đầu
      if (next < 0) next = items.length - 1;
      const target = items[Math.min(next, items.length - 1)];
      list.scrollTo({ left: target.offsetLeft - list.offsetLeft, behavior: "smooth" });
    },
    [currentIndex],
  );

  useEffect(() => {
    if (!many || paused) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = window.setInterval(() => {
      if (document.visibilityState === "visible") go(1);
    }, AUTOPLAY_MS);
    return () => window.clearInterval(timer);
  }, [many, paused, go]);

  const pause = () => setPaused(true);
  const resume = () => setPaused(false);

  const arrow =
    "absolute top-1/2 z-10 flex size-11 -translate-y-1/2 items-center justify-center rounded-full bg-paper/90 text-2xl leading-none text-ink shadow-lift transition-colors hover:bg-paper active:bg-paper-deep focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-paper";

  return (
    <div
      className="relative md:mx-auto md:max-w-6xl"
      data-campus="true"
      onPointerEnter={pause}
      onPointerLeave={resume}
      onTouchStart={pause}
      onTouchEnd={() => window.setTimeout(resume, AUTOPLAY_MS)}
      onFocus={pause}
      onBlur={resume}
    >
      <ul
        ref={listRef}
        tabIndex={0}
        aria-label={label}
        className="flex snap-x snap-mandatory gap-3 overflow-x-auto scroll-px-4 px-4 pb-1 [scrollbar-width:none] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-paper md:scroll-px-6 md:px-6 [&::-webkit-scrollbar]:hidden"
      >
        {slides.map((slide, i) => (
          <li key={slide.src} className="relative w-[86%] shrink-0 snap-start sm:w-[48%] md:w-[32%]">
            {/* eslint-disable-next-line @next/next/no-img-element -- ảnh đã nén sẵn nhiều cỡ bằng sharp, phục vụ qua /media */}
            <img
              src={slide.src}
              srcSet={slide.srcSet}
              // Khung thật 86vw: khai nhỏ để màn 3x lấy bản 800 thay vì 1600.
              sizes="(min-width: 768px) 380px, 50vw"
              alt={slide.alt}
              width={slide.width}
              height={slide.height}
              loading={i === 0 ? "eager" : "lazy"}
              decoding="async"
              className="aspect-[4/3] w-full rounded-md object-cover ring-1 ring-paper/10"
            />
            {slide.caption && (
              <p className="absolute inset-x-0 bottom-0 rounded-b-md bg-gradient-to-t from-ink/90 via-ink/60 to-transparent px-3 pb-3 pt-10 text-lg font-semibold leading-snug text-paper">
                {slide.caption}
              </p>
            )}
          </li>
        ))}
      </ul>
      {many && (
        <>
          <button type="button" onClick={() => go(-1)} aria-label={prevLabel} className={`${arrow} left-2 md:left-3`}>
            <span aria-hidden="true">‹</span>
          </button>
          <button type="button" onClick={() => go(1)} aria-label={nextLabel} className={`${arrow} right-2 md:right-3`}>
            <span aria-hidden="true">›</span>
          </button>
        </>
      )}
    </div>
  );
}
