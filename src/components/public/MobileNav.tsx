"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";
import type { NavItem } from "@/lib/i18n";

type Labels = { open: string; close: string; nav: string };

/** Nút ☰ + ngăn menu thả xuống (chỉ di động). Đóng bằng Esc, bấm nền mờ hoặc chọn link. */
export function MobileNav({ items, labels }: { items: NavItem[]; labels: Labels }) {
  const [open, setOpen] = useState(false);
  const panelId = useId();
  const buttonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpen(false);
        buttonRef.current?.focus();
      }
    }
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [open]);

  return (
    <div className="md:hidden">
      <button
        ref={buttonRef}
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        aria-label={open ? labels.close : labels.open}
        onClick={() => setOpen((value) => !value)}
        className="flex h-10 w-10 items-center justify-center rounded text-2xl leading-none text-stone-800 hover:bg-stone-100"
      >
        <span aria-hidden="true">{open ? "✕" : "☰"}</span>
      </button>

      {open && (
        <>
          <div
            aria-hidden="true"
            onClick={() => setOpen(false)}
            className="fixed inset-x-0 bottom-0 top-14 z-30 bg-stone-900/30"
          />
          <nav
            id={panelId}
            aria-label={labels.nav}
            className="fixed inset-x-0 top-14 z-40 border-b border-stone-200 bg-white shadow-lg"
          >
            <ul className="mx-auto max-w-5xl px-2 py-2">
              {items.map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    onClick={() => setOpen(false)}
                    className="block rounded px-3 py-3 text-base font-medium text-stone-800 hover:bg-stone-100"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </>
      )}
    </div>
  );
}
