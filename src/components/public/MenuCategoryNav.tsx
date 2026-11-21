"use client";

import { useEffect, useRef, useState } from "react";

type NavCategory = { slug: string; name: string };

/**
 * Thanh chip danh mục dính trên cùng trang Thực đơn (điện thoại `top-0` – header không dính; máy tính dưới header).
 * Chip là link neo `#slug` bình thường: bấm → cuộn tới tờ danh mục (cuộn mượt bằng CSS, không JS vẫn chạy).
 * Chip của tờ đang đọc tự sáng theo vị trí cuộn (IntersectionObserver) và tự trượt vào giữa thanh.
 */
export function MenuCategoryNav({ categories, label }: { categories: NavCategory[]; label: string }) {
  const [active, setActive] = useState<string | null>(categories[0]?.slug ?? null);
  const strip = useRef<HTMLUListElement>(null);
  const slugKey = categories.map((category) => category.slug).join("\n");

  // "Đang đọc" = tờ cắt qua dải ngay dưới thanh chip (cao ~30% màn hình). Lấy tờ trên cùng trong các tờ đang cắt.
  useEffect(() => {
    const slugs = slugKey.split("\n");
    const sheets = slugs.map((slug) => document.getElementById(slug)).filter((el): el is HTMLElement => el !== null);
    if (sheets.length === 0) return;
    const visible = new Set<string>();
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) visible.add(entry.target.id);
          else visible.delete(entry.target.id);
        }
        const first = slugs.find((slug) => visible.has(slug));
        if (first) setActive(first);
      },
      { rootMargin: "-150px 0px -65% 0px" },
    );
    for (const sheet of sheets) observer.observe(sheet);
    return () => observer.disconnect();
  }, [slugKey]);

  // Trượt ngang thanh chip cho chip đang sáng vào giữa (không dùng scrollIntoView – tránh làm trang nhảy dọc).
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
      className="sticky top-0 z-20 -mx-2 mb-6 border-b border-paper/10 bg-table/90 px-2 shadow-[0_8px_16px_-12px_rgb(0_0_0/0.6)] backdrop-blur sm:-mx-4 sm:px-4 md:top-16 md:-mx-6 md:mb-8 md:px-6"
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
                className={`flex min-h-11 items-center rounded-full border px-4 text-[0.95rem] font-medium transition-colors ${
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
