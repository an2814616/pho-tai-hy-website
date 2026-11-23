"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { formatPrice, menuItemPath, pick, ui, type Lang } from "@/lib/i18n";
import { dishParts } from "@/lib/menu-parts";
import type { PublicOptionGroup } from "@/lib/menu-options";
import type { PublicMenuItem } from "@/server/dal/menu";
import { AddToCartButton } from "./cart/AddToCartButton";
import { DishPhoto } from "./DishPhoto";
import { LinkPendingHint } from "./LinkPendingHint";

type Item = PublicMenuItem & { search: string };

const kbdClass = "rounded border border-b-2 border-line bg-white px-1.5 py-0.5 font-sans font-semibold text-ink";

/**
 * Danh sách gọn của danh mục Trưng bày: mỗi món một dòng "tên ···· giá" (link thật tới trang món).
 * - Dưới lg: chạm dòng → bảng chi tiết trượt lên (intercepting route `(.)thuc-don/[slug]`), không có bảng bên cạnh.
 * - Từ lg: bảng thông số dính bên phải; rê chuột / Tab / ↑↓ trên danh sách là bảng đổi món (ảnh hiện dần, chữ trượt
 *   lên, giá chạy số, chấm "mức giá" trượt). Bấm dòng vẫn mở chi tiết như trên điện thoại.
 */
export function MenuShowcaseList({
  items,
  lang,
  orderable,
  optionGroups,
  categoryName,
  range,
}: {
  items: Item[];
  lang: Lang;
  orderable: boolean;
  optionGroups: PublicOptionGroup[];
  categoryName: string;
  range: { min: number; max: number };
}) {
  const t = ui[lang];
  const [selected, setSelected] = useState(0);
  const item = items[Math.min(selected, items.length - 1)];

  /** ↑↓ chuyển giữa các dòng đang hiện (ô tìm món có thể ẩn bớt); focus → chọn món. */
  function onKeyDown(event: KeyboardEvent<HTMLUListElement>) {
    if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
    const rows = [...event.currentTarget.querySelectorAll<HTMLAnchorElement>("li:not([hidden]) a[data-row]")];
    const index = rows.indexOf(document.activeElement as HTMLAnchorElement);
    if (index === -1) return;
    const next = rows[index + (event.key === "ArrowDown" ? 1 : -1)];
    if (next) {
      event.preventDefault();
      next.focus();
    }
  }

  return (
    <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)] lg:items-start lg:gap-10">
      <ul onKeyDown={onKeyDown} className="-mx-2.5 divide-y divide-dashed divide-ink/15">
        {items.map((row, index) => (
          <li key={row.id} data-search={row.search} className="flex items-center gap-2 pr-2.5">
            <Link
              href={menuItemPath(lang, row.slug)}
              data-row
              data-selected={index === selected}
              onMouseEnter={() => setSelected(index)}
              onFocus={() => setSelected(index)}
              className="relative flex min-h-12 min-w-0 flex-1 items-baseline gap-2.5 rounded-md px-2.5 py-3 transition-[background-color,box-shadow] duration-200 before:absolute before:inset-y-2.5 before:left-0 before:w-[3px] before:rounded-full before:bg-brand before:opacity-0 before:transition-opacity hover:bg-paper-deep/70 lg:data-[selected=true]:bg-white lg:data-[selected=true]:shadow-card lg:data-[selected=true]:before:opacity-100"
            >
              <span className="min-w-0 font-display text-[1.17rem] leading-snug text-ink">
                {pick(row.nameVi, row.nameEn, lang)}
                {!row.isAvailable && (
                  <span className="ml-2 font-sans text-xs font-semibold text-ink-soft">· {t.soldOut}</span>
                )}
              </span>
              <span aria-hidden="true" className="min-w-4 flex-1 -translate-y-1 border-b border-dotted border-ink/30" />
              <span className={`shrink-0 font-semibold tabular-nums ${row.isAvailable ? "text-brand" : "text-ink-soft"}`}>
                {formatPrice(row.price, lang)}
              </span>
              <span aria-hidden="true" className="shrink-0 text-sm text-brass lg:hidden">
                ›
              </span>
              <LinkPendingHint />
            </Link>
            {orderable && row.isAvailable && (
              <AddToCartButton
                product={{ slug: row.slug, nameVi: row.nameVi, nameEn: row.nameEn, price: row.price }}
                lang={lang}
                size="icon"
                className="shrink-0"
                optionGroups={optionGroups}
              />
            )}
          </li>
        ))}
      </ul>
      {item && (
        <Inspector
          item={item}
          lang={lang}
          orderable={orderable}
          optionGroups={optionGroups}
          categoryName={categoryName}
          range={range}
        />
      )}
    </div>
  );
}

/** Bảng thông số (chỉ từ lg). Ảnh/chữ gắn `key` theo món → chạy lại hiệu ứng; giá và chấm mức giá giữ nguyên phần tử để chuyển mượt. */
function Inspector({
  item,
  lang,
  orderable,
  optionGroups,
  categoryName,
  range,
}: {
  item: Item;
  lang: Lang;
  orderable: boolean;
  optionGroups: PublicOptionGroup[];
  categoryName: string;
  range: { min: number; max: number };
}) {
  const t = ui[lang];
  const name = pick(item.nameVi, item.nameEn, lang);
  const description = pick(item.descriptionVi, item.descriptionEn, lang);
  const parts = lang === "vi" ? dishParts(item.nameVi) : [];
  const position = range.max === range.min ? 50 : ((item.price - range.min) / (range.max - range.min)) * 100;
  const price = useCountUp(item.price);

  return (
    <aside aria-label={categoryName} className="hidden lg:sticky lg:top-36 lg:block">
      <div className="overflow-hidden rounded-xl bg-white shadow-lift ring-1 ring-ink/5">
        <div className="overflow-hidden">
          <div key={item.slug} className="insp-photo-in">
            <DishPhoto
              image={item.image}
              name={name}
              lang={lang}
              sizes="(min-width: 1280px) 560px, 45vw"
              aspectClass="aspect-[2/1]"
              className={item.isAvailable ? "" : "opacity-50 grayscale"}
            />
          </div>
        </div>
        <div className="space-y-4 p-5">
          <div className="flex items-start justify-between gap-4">
            <div key={item.slug} className="insp-text-in min-w-0">
              <p className="text-xs font-semibold uppercase tracking-[0.12em] text-brass-ink">
                {categoryName}
                {item.isFeatured && ` · ★ ${t.featured}`}
              </p>
              <h3 className="mt-0.5 text-balance font-display text-[1.75rem] font-medium leading-tight text-ink">{name}</h3>
            </div>
            <p
              className={`shrink-0 pt-5 text-[1.35rem] font-semibold tabular-nums ${item.isAvailable ? "text-brand" : "text-ink-soft"}`}
            >
              {formatPrice(price, lang)}
            </p>
          </div>

          <div key={`${item.slug}-info`} className="insp-text-in space-y-4">
            {!item.isAvailable && (
              <p className="inline-block rounded-sm bg-ink/10 px-2 py-0.5 text-xs font-semibold text-ink-soft">{t.soldOut}</p>
            )}
            {description && <p className="leading-relaxed text-ink-soft">{description}</p>}
            {parts.length > 0 && (
              <div>
                <p className="mb-1.5 text-xs font-semibold uppercase tracking-[0.1em] text-ink">{t.dishPartsLabel}</p>
                <ul className="flex flex-wrap gap-1.5">
                  {parts.map((part) => (
                    <li key={part} className="rounded-full bg-paper px-2.5 py-1 text-sm font-medium text-ink ring-1 ring-line">
                      {part}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          {range.max > range.min && (
            <div>
              <p className="mb-2 flex justify-between gap-3 text-xs tabular-nums text-ink-soft">
                <span className="font-semibold uppercase tracking-[0.1em] text-ink">{t.priceInCategory}</span>
                <span>
                  {formatPrice(range.min, lang)} – {formatPrice(range.max, lang)}
                </span>
              </p>
              <div aria-hidden="true" className="relative h-1.5 rounded-full bg-paper-deep">
                <div
                  className="absolute inset-y-0 left-0 rounded-full bg-brand/30 transition-[width] duration-500 ease-out motion-reduce:transition-none"
                  style={{ width: `${position}%` }}
                />
                <div
                  className="absolute top-1/2 -ml-[7px] size-3.5 -translate-y-1/2 rounded-full bg-brand ring-[3px] ring-white transition-[left] duration-500 ease-out motion-reduce:transition-none"
                  style={{ left: `${position}%` }}
                />
              </div>
            </div>
          )}

          <div className="flex flex-wrap gap-3">
            {/* Dòng bên trái đã là link tới món → nút này bỏ khỏi thứ tự Tab cho khỏi lặp. */}
            <Link
              href={menuItemPath(lang, item.slug)}
              tabIndex={-1}
              className="inline-flex min-h-11 flex-1 items-center justify-center rounded-sm border border-brand px-4 font-semibold text-brand transition-colors hover:bg-brand hover:text-paper"
            >
              {t.viewDishDetail}
            </Link>
            {orderable && item.isAvailable && (
              <AddToCartButton
                product={{ slug: item.slug, nameVi: item.nameVi, nameEn: item.nameEn, price: item.price }}
                lang={lang}
                size="lg"
                className="flex-1"
                optionGroups={optionGroups}
              />
            )}
          </div>
          <p aria-hidden="true" className="flex items-center gap-1.5 text-xs text-ink-soft">
            <kbd className={kbdClass}>↑</kbd>
            <kbd className={kbdClass}>↓</kbd>
            {t.switchDishHint}
          </p>
        </div>
      </div>
    </aside>
  );
}

/** Giá "chạy số" từ món trước sang món đang chọn (~0,4 giây, làm tròn 1.000đ). Giảm chuyển động → nhảy thẳng. */
function useCountUp(target: number): number {
  const [value, setValue] = useState(target);
  const current = useRef(target);
  useEffect(() => {
    const start = current.current;
    if (start === target) return;
    const instant = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const began = performance.now();
    let frame = 0;
    const tick = (now: number) => {
      const k = instant ? 1 : Math.min(1, (now - began) / 380);
      const eased = 1 - (1 - k) ** 3;
      const next = k === 1 ? target : Math.round((start + (target - start) * eased) / 1000) * 1000;
      current.current = next;
      setValue(next);
      if (k < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [target]);
  return value;
}
