"use client";

import { useEffect, useRef } from "react";

type NavCategory = { slug: string; name: string };

/**
 * Thanh tab danh mục dính dưới header trên trang Thực đơn = mục lục của cuốn thực đơn (`MenuBook`):
 * bấm tab → lật tới trang đó. Tab của trang đang mở được tô đậm và tự trượt vào giữa thanh.
 * Không JS → vẫn là các link neo `#slug` bình thường (mọi trang hiện liền nhau).
 */
export function MenuCategoryNav({
  categories,
  label,
  active,
  onSelect,
}: {
  categories: NavCategory[];
  label: string;
  active: string | null;
  onSelect: (slug: string) => void;
}) {
  const strip = useRef<HTMLUListElement>(null);

  // Trượt ngang thanh tab cho tab đang chọn vào giữa (không dùng scrollIntoView – tránh làm trang nhảy dọc).
  useEffect(() => {
    const list = strip.current;
    if (!list) return;
    const chip = active ? list.querySelector<HTMLElement>(`[data-slug="${CSS.escape(active)}"]`) : null;
    const left = chip ? chip.offsetLeft - (list.clientWidth - chip.offsetWidth) / 2 : 0;
    const smooth = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    list.scrollTo({ left, behavior: smooth ? "smooth" : "auto" });
  }, [active]);

  return (
    <nav
      aria-label={label}
      className="below-header sticky top-16 z-20 -mx-4 mb-8 border-b border-paper/10 bg-table/90 px-4 shadow-[0_8px_16px_-12px_rgb(0_0_0/0.6)] backdrop-blur"
    >
      <ul ref={strip} className="flex gap-2 overflow-x-auto py-2.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {categories.map((category) => {
          const current = category.slug === active;
          return (
            <li key={category.slug} className="shrink-0">
              <a
                href={`#${category.slug}`}
                data-slug={category.slug}
                aria-current={current ? "page" : undefined}
                onClick={(event) => {
                  event.preventDefault();
                  onSelect(category.slug);
                }}
                className={`flex min-h-11 items-center rounded-full border px-4 text-sm font-medium transition-colors ${
                  current
                    ? "border-paper bg-paper text-ink shadow-card"
                    : "border-paper/20 bg-paper/5 text-paper/85 hover:border-paper/50 hover:text-paper"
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
