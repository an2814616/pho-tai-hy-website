"use client";

import { useEffect, useId, useRef, useState } from "react";
import { fold } from "@/lib/fold";
import { PhoneIcon } from "./icons";

type Labels = {
  label: string;
  placeholder: string;
  clear: string;
  /** "Tìm thấy {n} món" */
  results: string;
  /** "Không thấy món “{q}”…" */
  empty: string;
  askShop: string;
};

/**
 * Ô tìm món trên trang Thực đơn: lọc ngay trên máy (không gọi máy chủ), không phân biệt dấu, mọi từ phải khớp
 * ("tai nam" → "Phở tái nạm"). Thực đơn vẫn render đủ ở máy chủ; ô này chỉ ẩn bằng thuộc tính `hidden`:
 * món (`[data-search]`), tờ danh mục không còn món (`[data-category]`) và chip của tờ đó.
 * Không JS → ô tìm không hiện (`hidden` tới khi hydrate), khách vẫn dùng Ctrl+F được.
 */
export function MenuSearch({ listId, labels, phone }: { listId: string; labels: Labels; phone: string | null }) {
  const [query, setQuery] = useState("");
  const [ready, setReady] = useState(false);
  const [count, setCount] = useState<number | null>(null);
  const input = useRef<HTMLInputElement>(null);
  const statusId = useId();

  // eslint-disable-next-line react-hooks/set-state-in-effect -- chỉ hiện ô tìm khi đã có JS để lọc
  useEffect(() => setReady(true), []);

  useEffect(() => {
    const list = document.getElementById(listId);
    if (!list) return;
    const words = fold(query).split(" ").filter(Boolean);
    const active = words.length > 0;
    let shown = 0;
    for (const item of list.querySelectorAll<HTMLElement>("[data-search]")) {
      const match = !active || words.every((word) => (item.dataset.search ?? "").includes(word));
      item.hidden = !match;
      if (match) shown += 1;
    }
    for (const sheet of list.querySelectorAll<HTMLElement>("[data-category]")) {
      const empty = active && !sheet.querySelector("[data-search]:not([hidden])");
      sheet.hidden = empty;
      const chip = document.querySelector<HTMLElement>(`[data-slug="${CSS.escape(sheet.id)}"]`)?.closest("li");
      if (chip) chip.hidden = empty;
    }
    // Không còn món nào → ẩn luôn thanh chip (khỏi để lại dải tối trống).
    const nav = document.querySelector<HTMLElement>("[data-slug]")?.closest("nav");
    if (nav) nav.hidden = active && shown === 0;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- đồng bộ số món sau khi lọc DOM
    setCount(active ? shown : null);
  }, [query, listId]);

  return (
    <div hidden={!ready} className="mb-3 md:mb-4">
      <div className="relative">
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          className="pointer-events-none absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-ink-soft"
          fill="none"
          stroke="currentColor"
          strokeWidth={1.75}
          strokeLinecap="round"
        >
          <circle cx="11" cy="11" r="6.5" />
          <path d="m16 16 4 4" />
        </svg>
        <input
          ref={input}
          type="search"
          enterKeyHint="search"
          autoComplete="off"
          aria-label={labels.label}
          aria-describedby={statusId}
          placeholder={labels.placeholder}
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          className="h-12 w-full rounded-lg border border-paper/20 bg-paper pl-11 pr-12 text-base text-ink shadow-card placeholder:text-ink-soft/70 focus:border-brass focus:outline-none focus:ring-3 focus:ring-brass/30 [&::-webkit-search-cancel-button]:hidden"
        />
        {query && (
          <button
            type="button"
            aria-label={labels.clear}
            onClick={() => {
              setQuery("");
              input.current?.focus();
            }}
            className="absolute right-1 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-md text-ink-soft hover:text-ink"
          >
            <span aria-hidden="true" className="text-xl leading-none">
              ×
            </span>
          </button>
        )}
      </div>
      <p id={statusId} aria-live="polite" className={count ? "mt-2 text-sm text-paper/80" : "sr-only"}>
        {count ? labels.results.replace("{n}", String(count)) : ""}
      </p>
      {count === 0 && (
        <div role="status" className="mt-2 rounded-lg bg-paper px-4 py-4 text-ink shadow-card">
          <p>{labels.empty.replace("{q}", query.trim())}</p>
          {phone && (
            <a
              href={`tel:${phone}`}
              className="mt-3 inline-flex min-h-11 items-center gap-2 rounded-sm bg-brand px-4 font-medium text-paper hover:bg-brand-dark"
            >
              <PhoneIcon width={18} height={18} />
              {labels.askShop}
            </a>
          )}
        </div>
      )}
    </div>
  );
}
