"use client";

import { useRouter } from "next/navigation";
import Link from "next/link";
import { useEffect, useId, useMemo, useState, useSyncExternalStore } from "react";
import { orderPath, type Lang } from "@/lib/i18n";
import { normalizeOrderCode } from "@/lib/order-code";
import { orderUi } from "@/lib/order-i18n";
import { ArrowRightIcon } from "../icons";
import { parseRecentOrders, recentOrdersSnapshot, rememberOrder, subscribeRecentOrders } from "./recent-orders";

const serverSnapshot = () => null;

/**
 * Khối "Đơn của anh/chị" ở trang giỏ: danh sách đơn gần đây trên máy này (nếu có) + ô tra cứu theo mã đơn
 * (đổi máy / người khác đặt hộ). Chỉ điều hướng tới trang đơn; mã sai định dạng → báo ngay, không gửi đi.
 */
export function RecentOrders({ lang }: { lang: Lang }) {
  const t = orderUi[lang];
  const raw = useSyncExternalStore(subscribeRecentOrders, recentOrdersSnapshot, serverSnapshot);
  const orders = useMemo(() => parseRecentOrders(raw), [raw]);
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const inputId = useId();
  const time = useMemo(
    () =>
      new Intl.DateTimeFormat(lang === "vi" ? "vi-VN" : "en-GB", {
        timeZone: "Asia/Ho_Chi_Minh",
        hour: "2-digit",
        minute: "2-digit",
        day: "2-digit",
        month: "2-digit",
      }),
    [lang],
  );

  return (
    <section
      aria-labelledby="my-orders"
      data-recent-orders
      className="mt-8 rounded-lg bg-card p-5 shadow-card ring-1 ring-paper/10 md:mt-10 md:p-6"
    >
      <h2 id="my-orders" className="font-display text-2xl font-medium text-paper">
        {t.myOrders}
      </h2>

      {orders.length > 0 && (
        <>
          <p className="mt-1 text-sm text-paper/75">{t.recentOrdersHint}</p>
          <ul className="mt-4 divide-y divide-paper/10 overflow-hidden rounded-md ring-1 ring-paper/15">
            {orders.map((order) => (
              <li key={order.code}>
                <Link
                  href={orderPath(lang, order.code)}
                  data-recent-order={order.code}
                  className="flex min-h-14 items-center justify-between gap-3 bg-paper/[0.06] px-4 py-2.5 transition-colors hover:bg-paper/[0.06]"
                >
                  <span className="min-w-0">
                    <span className="block font-semibold tracking-wide text-paper tabular-nums">{order.code}</span>
                    <span className="block text-sm text-paper/75 tabular-nums">
                      {t.placedAt} {time.format(new Date(order.at))}
                    </span>
                  </span>
                  <span className="flex shrink-0 items-center gap-1.5 text-sm font-medium text-brass-light">
                    {t.viewOrder}
                    <ArrowRightIcon width={16} height={16} />
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </>
      )}

      <form
        className="mt-5"
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          const value = String(new FormData(event.currentTarget).get("code") ?? "");
          const code = normalizeOrderCode(value);
          if (!code) {
            setError(t.lookupInvalid);
            return;
          }
          setError(null);
          router.push(orderPath(lang, code));
        }}
      >
        <label htmlFor={inputId} className="mb-1.5 block font-medium text-paper">
          {t.lookupLabel}
        </label>
        <div className="flex gap-2">
          <input
            id={inputId}
            name="code"
            inputMode="text"
            autoCapitalize="characters"
            autoComplete="off"
            spellCheck={false}
            maxLength={12}
            placeholder={t.lookupPlaceholder}
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? `${inputId}-error` : undefined}
            onChange={() => error && setError(null)}
            className="min-h-12 min-w-0 flex-1 rounded-md border border-paper/15 bg-card px-3 text-base uppercase tracking-wide text-paper transition-colors placeholder:normal-case placeholder:tracking-normal placeholder:text-paper/50 hover:border-paper/40 focus:border-brass-light focus:outline-none focus:ring-3 focus:ring-brass-light/15 aria-[invalid=true]:border-brass-light"
          />
          <button
            type="submit"
            className="min-h-12 shrink-0 rounded-sm bg-paper/10 px-5 font-medium text-paper shadow-card transition-[background-color,scale] duration-150 hover:bg-paper/20 active:scale-[0.97]"
          >
            {t.lookupSubmit}
          </button>
        </div>
        {error && (
          <p id={`${inputId}-error`} role="alert" className="mt-1.5 text-sm text-alert">
            {error}
          </p>
        )}
      </form>
    </section>
  );
}

/** Đặt trong trang đơn: ghi nhớ mã đơn vào "Đơn gần đây" trên máy này (không render gì). */
export function RememberOrder({ code }: { code: string }) {
  useEffect(() => {
    rememberOrder(code);
  }, [code]);
  return null;
}
