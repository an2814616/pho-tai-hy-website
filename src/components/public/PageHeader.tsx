import type { ReactNode } from "react";

/** Đầu trang con: nhãn nhỏ + tiêu đề serif + đoạn dẫn, có đường kẻ mảnh bên dưới. */
export function PageHeader({ eyebrow, title, intro }: { eyebrow?: string; title: string; intro?: ReactNode }) {
  return (
    <header className="mb-10 border-b border-line pb-8 md:mb-12">
      {eyebrow && <p className="mb-3 text-xs font-semibold uppercase tracking-[0.1em] text-brass-ink md:tracking-[0.18em]">{eyebrow}</p>}
      <h1 className="font-display text-4xl font-medium leading-[1.1] tracking-tight text-ink md:text-5xl">{title}</h1>
      {intro && <p className="mt-4 max-w-2xl text-lg leading-relaxed text-ink-soft">{intro}</p>}
    </header>
  );
}
