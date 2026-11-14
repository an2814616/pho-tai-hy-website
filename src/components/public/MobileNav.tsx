"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";
import type { NavItem } from "@/lib/i18n";
import { CloseIcon, MenuIcon } from "./icons";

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
        className="flex h-11 w-11 items-center justify-center rounded-sm text-ink hover:bg-paper-deep"
      >
        {open ? <CloseIcon width={22} height={22} /> : <MenuIcon width={22} height={22} />}
      </button>

      {open && (
        <>
          <div
            aria-hidden="true"
            onClick={() => setOpen(false)}
            className="fixed inset-x-0 bottom-0 top-16 z-30 bg-ink/40"
          />
          <nav
            id={panelId}
            aria-label={labels.nav}
            className="fixed inset-x-0 top-16 z-40 border-b border-line bg-paper shadow-lg"
          >
            <ul className="mx-auto max-w-6xl divide-y divide-line px-4 py-2">
              {items.map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    onClick={() => setOpen(false)}
                    className="block py-3.5 font-display text-xl text-ink"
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
