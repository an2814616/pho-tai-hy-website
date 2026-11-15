"use client";

import { useEffect, useRef, useState } from "react";

type NavCategory = { slug: string; name: string };

/**
 * Thanh tab danh mục dính dưới header trên trang Thực đơn. Danh mục đang đọc (vùng giữa màn hình) được tô đậm
 * và tự trượt vào giữa thanh – khách luôn biết mình đang ở đâu trong thực đơn dài.
 * Không JS → vẫn là các link neo `#slug` bình thường (khung tĩnh render sẵn, chưa tô tab nào).
 */
export function MenuCategoryNav({ categories, label }: { categories: NavCategory[]; label: string }) {
  const [active, setActive] = useState<string | null>(null);
  const strip = useRef<HTMLUListElement>(null);

  useEffect(() => {
    const sections = categories
      .map((category) => document.getElementById(category.slug))
      .filter((el): el is HTMLElement => Boolean(el));
    if (sections.length === 0) return;
    // Đang đọc = danh mục cuối cùng có đầu đã qua vạch 35% chiều cao màn hình; chưa qua danh mục nào → không tô.
    // Tính theo vị trí cuộn (gom bằng requestAnimationFrame) nên cuộn ngược lên đầu trang cũng cập nhật đúng.
    let frame = 0;
    const update = () => {
      frame = 0;
      const line = window.innerHeight * 0.35;
      let current: string | null = null;
      for (const section of sections) {
        if (section.getBoundingClientRect().top > line) break;
        current = section.id;
      }
      setActive(current);
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    schedule();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      cancelAnimationFrame(frame);
    };
  }, [categories]);

  // Trượt ngang thanh tab cho tab đang chọn vào giữa (không dùng scrollIntoView – tránh làm trang nhảy dọc).
  useEffect(() => {
    const list = strip.current;
    if (!list) return;
    const chip = active ? list.querySelector<HTMLElement>(`[data-slug="${CSS.escape(active)}"]`) : null;
    // Chưa tới danh mục nào (đầu trang) → thanh tab về đầu.
    const left = chip ? chip.offsetLeft - (list.clientWidth - chip.offsetWidth) / 2 : 0;
    const smooth = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    list.scrollTo({ left, behavior: smooth ? "smooth" : "auto" });
  }, [active]);

  return (
    <nav
      aria-label={label}
      className="below-header sticky top-16 z-20 -mx-4 mb-8 border-b border-line/80 bg-paper/90 px-4 shadow-[0_6px_14px_-12px_rgb(29_25_22/0.35)] backdrop-blur"
    >
      <ul ref={strip} className="flex gap-2 overflow-x-auto py-2.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {categories.map((category) => {
          const current = category.slug === active;
          return (
            <li key={category.slug} className="shrink-0">
              <a
                href={`#${category.slug}`}
                data-slug={category.slug}
                aria-current={current ? "true" : undefined}
                onClick={() => setActive(category.slug)}
                className={`flex min-h-11 items-center rounded-full border px-4 text-sm font-medium transition-colors ${
                  current
                    ? "border-ink bg-ink text-paper shadow-card"
                    : "border-line bg-white/80 text-ink-soft hover:border-ink/40 hover:text-ink"
                }`}
              >
                {category.name}
              </a>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
