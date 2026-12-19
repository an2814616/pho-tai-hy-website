"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import { formatPrice, pick, ui, type Lang } from "@/lib/i18n";
import { optionsPrice, resolveOptions, type PublicOptionGroup } from "@/lib/menu-options";
import { CloseIcon } from "../icons";
import { addToCart, MAX_QTY, type CartProduct } from "./cart-store";

/**
 * Bảng chọn topping / sở thích phục vụ (ADR 0004) khi khách thêm món có nhóm tuỳ chọn.
 * `<dialog>` modal: điện thoại trượt lên từ đáy (rộng hết, cao tối đa 88vh, cuộn bên trong); từ sm là hộp giữa màn hình.
 * Nhóm `maxSelect = 1` chọn lại thì thay lựa chọn cũ; nhóm đủ số tối đa thì khoá các lựa chọn còn lại.
 * Giá chỉ để hiển thị – máy chủ tính lại khi đặt.
 */
export function OptionSheet({
  product,
  groups,
  lang,
  onClose,
}: {
  /** Món gốc: `price` là giá món chưa gồm tuỳ chọn */
  product: Omit<CartProduct, "options">;
  groups: PublicOptionGroup[];
  lang: Lang;
  onClose: () => void;
}) {
  const t = ui[lang];
  const dialog = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const [selected, setSelected] = useState<string[]>([]);
  const [qty, setQty] = useState(1);
  const [full, setFull] = useState(false);
  const name = pick(product.nameVi, product.nameEn, lang);

  // Mở dạng modal khi gắn vào trang. Không gọi close() khi gỡ: dialog rời DOM là tự đóng
  // (gọi close() trong cleanup sẽ bắn sự kiện "close" → StrictMode ở dev đóng bảng ngay).
  useEffect(() => {
    const el = dialog.current;
    if (el && !el.open) el.showModal();
  }, []);

  const picked = useMemo(() => resolveOptions(groups, selected) ?? [], [groups, selected]);
  const unitPrice = product.price + optionsPrice(picked);

  const toggle = (group: PublicOptionGroup, optionId: string) => {
    setFull(false);
    setSelected((current) => {
      if (current.includes(optionId)) return current.filter((id) => id !== optionId);
      const groupIds = new Set(group.options.map((option) => option.id));
      const inGroup = current.filter((id) => groupIds.has(id));
      if (group.maxSelect === 1) return [...current.filter((id) => !groupIds.has(id)), optionId];
      if (group.maxSelect !== null && inGroup.length >= group.maxSelect) return current;
      return [...current, optionId];
    });
  };

  const submit = () => {
    const ok = addToCart({ ...product, price: unitPrice, options: picked.map((option) => option.id) }, qty);
    if (!ok) {
      setFull(true);
      return;
    }
    dialog.current?.close();
  };

  const stepper =
    "flex size-11 items-center justify-center rounded-full text-xl leading-none text-brass-light ring-1 ring-brass-light/40 transition-colors hover:bg-brand hover:text-paper disabled:text-ink-soft/40 disabled:ring-paper/15 disabled:hover:bg-transparent";

  return (
    <dialog
      ref={dialog}
      aria-labelledby={titleId}
      onClose={onClose}
      onClick={(event) => {
        if (event.target === dialog.current) dialog.current?.close(); // bấm nền mờ → đóng
      }}
      data-option-sheet
      className="fixed inset-x-0 bottom-0 top-auto m-0 max-h-[88dvh] w-full max-w-none overflow-hidden rounded-t-2xl bg-table p-0 text-paper shadow-lift backdrop:bg-black/70 sm:inset-0 sm:m-auto sm:h-fit sm:max-h-[85vh] sm:max-w-lg sm:rounded-2xl"
    >
      <div className="flex max-h-[88dvh] flex-col sm:max-h-[85vh]">
        <header className="flex items-start justify-between gap-3 border-b border-paper/15 bg-card px-4 pb-3 pt-4 sm:px-5">
          <div className="min-w-0">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-brass-light">{t.optionsTitle}</p>
            <h2 id={titleId} className="mt-0.5 font-display text-2xl font-medium leading-tight">
              {name}
            </h2>
            <p className="mt-0.5 text-sm tabular-nums text-paper/75">{formatPrice(product.price, lang)}</p>
          </div>
          <button
            type="button"
            onClick={() => dialog.current?.close()}
            aria-label={t.closeSheet}
            className="-mr-2 flex size-11 shrink-0 items-center justify-center rounded-full text-paper/75 hover:bg-paper/15 hover:text-paper"
          >
            <CloseIcon />
          </button>
        </header>

        <div className="flex-1 space-y-5 overflow-y-auto overscroll-contain px-4 py-4 sm:px-5">
          {groups.map((group) => {
            const groupIds = new Set(group.options.map((option) => option.id));
            const count = selected.filter((id) => groupIds.has(id)).length;
            const atMax = group.maxSelect !== null && group.maxSelect > 1 && count >= group.maxSelect;
            const rule =
              group.maxSelect === 1
                ? t.optionPickOne
                : group.maxSelect
                  ? t.optionPickUpTo.replace("{n}", String(group.maxSelect))
                  : t.optionAny;
            return (
              <fieldset key={group.id} data-option-group={group.id}>
                <legend className="flex w-full items-baseline justify-between gap-3">
                  <span className="font-display text-lg font-medium">{pick(group.nameVi, group.nameEn, lang)}</span>
                  <span className="shrink-0 text-xs text-paper/75">{rule}</span>
                </legend>
                <ul className="mt-2 divide-y divide-paper/10 overflow-hidden rounded-lg bg-card ring-1 ring-paper/10">
                  {group.options.map((option) => {
                    const checked = selected.includes(option.id);
                    const disabled = !option.isAvailable || (atMax && !checked);
                    return (
                      <li key={option.id}>
                        <label
                          className={`flex min-h-12 cursor-pointer items-center gap-3 px-3 py-2 ${
                            disabled ? "cursor-not-allowed opacity-50" : "hover:bg-paper/[0.06]"
                          } ${checked ? "bg-brass-light/10" : ""}`}
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            disabled={disabled}
                            onChange={() => toggle(group, option.id)}
                            className="size-5 shrink-0 accent-brand"
                          />
                          <span className="min-w-0 flex-1">{pick(option.nameVi, option.nameEn, lang)}</span>
                          <span className="shrink-0 text-sm tabular-nums text-paper/75">
                            {!option.isAvailable ? t.optionSoldOut : option.price > 0 ? `+${formatPrice(option.price, lang)}` : ""}
                          </span>
                        </label>
                      </li>
                    );
                  })}
                </ul>
              </fieldset>
            );
          })}

          <div className="flex items-center justify-between gap-4">
            <span className="font-medium">{t.quantity}</span>
            <div className="flex items-center gap-3" role="group" aria-label={t.quantity}>
              <button type="button" className={stepper} onClick={() => setQty((q) => Math.max(1, q - 1))} disabled={qty <= 1} aria-label={`${t.decreaseQty}: ${name}`}>
                <span aria-hidden="true">−</span>
              </button>
              <span aria-live="polite" className="min-w-6 text-center text-lg font-semibold tabular-nums">
                {qty}
              </span>
              <button type="button" className={stepper} onClick={() => setQty((q) => Math.min(MAX_QTY, q + 1))} disabled={qty >= MAX_QTY} aria-label={`${t.increaseQty}: ${name}`}>
                <span aria-hidden="true">+</span>
              </button>
            </div>
          </div>
        </div>

        <footer className="border-t border-paper/15 bg-card px-4 pb-[calc(0.75rem+env(safe-area-inset-bottom))] pt-3 sm:px-5 sm:pb-4">
          {full && (
            <p role="alert" className="mb-2 text-sm text-alert">
              {t.cartFull}
            </p>
          )}
          <button
            type="button"
            onClick={submit}
            data-option-submit
            className="flex min-h-12 w-full items-center justify-center gap-2 rounded-sm bg-brand px-5 font-medium text-paper shadow-card transition-[background-color,scale] duration-150 hover:bg-brand-dark active:scale-[0.98]"
          >
            {t.addToCartLong}
            <span aria-hidden="true" className="text-paper/60">
              ·
            </span>
            <span className="tabular-nums">{formatPrice(unitPrice * qty, lang)}</span>
          </button>
        </footer>
      </div>
    </dialog>
  );
}
