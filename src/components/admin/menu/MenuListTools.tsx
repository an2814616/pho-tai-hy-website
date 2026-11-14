"use client";

import { createContext, useContext, useState, type ReactNode } from "react";

/**
 * Công cụ cho danh sách Thực đơn trong CMS (bước 22a), ưu tiên điện thoại:
 * ô tìm món (không cần gõ dấu), nút "Sắp xếp" (hiện mũi tên lên/xuống), dải chip nhảy tới danh mục,
 * thu gọn từng danh mục. Danh sách vẫn render trên máy chủ; các form bật/tắt nhãn chạy cả khi chưa tải JS.
 */

type Tools = { query: string; sorting: boolean };
const ToolsContext = createContext<Tools>({ query: "", sorting: false });

/** Bỏ dấu tiếng Việt + chữ thường để "pho tai" tìm được "Phở Tái". */
export function normalizeSearch(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[đĐ]/g, "d")
    .toLowerCase()
    .trim();
}

const matches = (name: string, q: string) => q === "" || normalizeSearch(name).includes(q);

export function MenuListTools({
  categories,
  children,
}: {
  categories: { id: string; name: string; items: string[] }[];
  children: ReactNode;
}) {
  const [rawQuery, setRawQuery] = useState("");
  const [sorting, setSorting] = useState(false);
  const query = normalizeSearch(rawQuery);
  const found = query === "" ? null : categories.reduce((n, c) => n + c.items.filter((i) => matches(i, query)).length, 0);

  return (
    <ToolsContext.Provider value={{ query, sorting }}>
      <div className="sticky top-0 z-20 -mx-4 space-y-2 border-b border-stone-200 bg-stone-50/95 px-4 py-2 backdrop-blur sm:static sm:mx-0 sm:border-0 sm:bg-transparent sm:px-0 sm:py-0 sm:backdrop-blur-none">
        <div className="flex gap-2">
          <label className="relative min-w-0 flex-1">
            <span className="sr-only">Tìm món</span>
            <input
              type="search"
              value={rawQuery}
              onChange={(e) => setRawQuery(e.target.value)}
              placeholder="Tìm món… (vd. pho tai)"
              enterKeyHint="search"
              data-menu-search
              className="block min-h-11 w-full rounded-lg border border-stone-300 bg-white px-3 text-base text-stone-900 placeholder:text-stone-400 focus:border-red-700 focus:outline-none focus:ring-2 focus:ring-red-700/20"
            />
          </label>
          <button
            type="button"
            onClick={() => setSorting((s) => !s)}
            aria-pressed={sorting}
            data-sort-toggle
            className={`inline-flex min-h-11 shrink-0 items-center rounded-lg px-3 text-sm font-semibold ring-1 transition-colors ${
              sorting
                ? "bg-stone-900 text-white ring-stone-900"
                : "bg-white text-stone-700 ring-stone-300 hover:bg-stone-100"
            }`}
          >
            {sorting ? "Xong" : "Sắp xếp"}
          </button>
        </div>
        {query === "" && categories.length > 1 && (
          <nav aria-label="Nhảy tới danh mục" className="-mx-4 overflow-x-auto px-4 [scrollbar-width:none] sm:mx-0 sm:px-0">
            <ul className="flex gap-1.5 whitespace-nowrap">
              {categories.map((c) => (
                <li key={c.id}>
                  <a
                    href={`#cat-${c.id}`}
                    className="inline-flex min-h-11 items-center gap-1 rounded-full bg-white px-3 text-sm text-stone-700 sm:min-h-9 ring-1 ring-stone-200 hover:bg-stone-100"
                  >
                    {c.name}
                    <span className="text-xs text-stone-400">{c.items.length}</span>
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        )}
        {found !== null && (
          <p role="status" className="text-sm text-stone-600" data-search-count>
            {found > 0 ? `Tìm thấy ${found} món` : "Không tìm thấy món nào"}
          </p>
        )}
      </div>
      <div data-sorting={sorting ? "on" : "off"} className="group/menu space-y-6">
        {children}
      </div>
    </ToolsContext.Provider>
  );
}

/** Một danh mục: nút thu gọn + phần đầu (từ máy chủ) + danh sách món. Đang tìm → mở hết, ẩn danh mục không khớp. */
export function CategoryCollapse({
  id,
  name,
  itemNames,
  header,
  children,
}: {
  id: string;
  name: string;
  itemNames: string[];
  header: ReactNode;
  children: ReactNode;
}) {
  const { query } = useContext(ToolsContext);
  const [open, setOpen] = useState(true);
  const visible = query === "" || itemNames.some((n) => matches(n, query));
  const expanded = query !== "" || open;
  const bodyId = `cat-body-${id}`;

  return (
    <section
      id={`cat-${id}`}
      aria-label={`Danh mục ${name}`}
      hidden={!visible}
      data-category
      className="scroll-mt-32 overflow-hidden rounded-xl border border-stone-200 bg-white shadow-xs sm:scroll-mt-4"
    >
      <div
        data-category-row
        className={`flex items-center gap-1 bg-stone-100/70 py-1.5 pr-2 pl-1 sm:gap-2 sm:pr-3 ${expanded ? "border-b border-stone-200" : ""}`}
      >
        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          aria-expanded={expanded}
          aria-controls={bodyId}
          aria-label={`${expanded ? "Thu gọn" : "Mở"} ${name}`}
          disabled={query !== ""}
          data-collapse-toggle
          className="flex size-11 shrink-0 items-center justify-center rounded-lg text-stone-500 hover:bg-stone-200/70 hover:text-stone-900 disabled:opacity-40"
        >
          <svg
            viewBox="0 0 24 24"
            width={20}
            height={20}
            fill="none"
            stroke="currentColor"
            strokeWidth={2}
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
            className={`transition-transform ${expanded ? "" : "-rotate-90"}`}
          >
            <path d="m6 9 6 6 6-6" />
          </svg>
        </button>
        {header}
      </div>
      <div id={bodyId} hidden={!expanded}>
        {children}
      </div>
    </section>
  );
}

/** Một dòng món: ẩn khi không khớp ô tìm. */
export function FilterRow({ name, className, children }: { name: string; className?: string; children: ReactNode }) {
  const { query } = useContext(ToolsContext);
  return (
    <li data-item-row hidden={!matches(name, query)} className={className}>
      {children}
    </li>
  );
}
