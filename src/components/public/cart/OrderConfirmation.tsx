import { notFound } from "next/navigation";
import { phoneDigits, zaloUrl } from "@/lib/branch-links";
import { formatShopDateTime, formatShopTime } from "@/lib/hours";
import { formatPrice, pick, ui, type Lang } from "@/lib/i18n";
import { orderUi } from "@/lib/order-i18n";
import { formatKm } from "@/lib/order-pricing";
import { getMainBranch } from "@/server/dal/branch";
import { getPublicOrder } from "@/server/dal/orders";
import { OrderAutoRefresh } from "./OrderAutoRefresh";

const STATUS_TONE = {
  NEW: "bg-brass/15 text-brass-ink",
  PREPARING: "bg-brand/10 text-brand",
  DELIVERING: "bg-brand/10 text-brand",
  COMPLETED: "bg-ink/10 text-ink",
  CANCELLED: "bg-ink/10 text-ink-soft",
} as const;

/** Trang xác nhận đơn (gọi trong `<Suspense>`). Không hiện tên / SĐT / địa chỉ khách. */
export async function OrderConfirmation({ params, lang }: { params: Promise<{ code: string }>; lang: Lang }) {
  const { code } = await params;
  const [order, branch] = await Promise.all([getPublicOrder(decodeURIComponent(code)), getMainBranch()]);
  if (!order) notFound();

  const t = orderUi[lang];
  const u = ui[lang];
  const statusKey = `status${order.status}` as const;
  const active = order.status === "NEW" || order.status === "PREPARING" || order.status === "DELIVERING";
  const button =
    "inline-flex min-h-11 items-center rounded-sm border border-brand px-4 font-medium text-brand hover:bg-brand hover:text-paper";

  return (
    <div className="max-w-2xl space-y-8">
      {active && <OrderAutoRefresh seconds={20} />}
      {order.status === "NEW" && (
        <div className="space-y-1">
          <p className="text-lg text-ink">{t.orderThanks}</p>
          {order.confirmBy && (
            <p className="text-ink-soft" data-confirm-by>
              {t.confirmBy
                .replace("{minutes}", String(order.autoCancelMinutes))
                .replace("{time}", formatShopTime(order.confirmBy))}
            </p>
          )}
        </div>
      )}

      <dl className="grid gap-4 rounded-sm border border-line bg-white/70 p-5 sm:grid-cols-2 md:p-6">
        <div>
          <dt className="text-sm text-ink-soft">{t.orderCode}</dt>
          <dd className="font-display text-3xl font-medium tracking-wide text-ink">{order.code}</dd>
        </div>
        <div>
          <dt className="text-sm text-ink-soft">{t.statusLabel}</dt>
          <dd>
            <span
              data-order-status={order.status}
              aria-live="polite"
              className={`mt-1 inline-block rounded-sm px-2.5 py-1 text-sm font-semibold ${STATUS_TONE[order.status]}`}
            >
              {t[statusKey]}
            </span>
            {order.status === "CANCELLED" && order.cancelReason && (
              <p className="mt-2 text-ink" data-cancel-reason>
                {t[`cancel${order.cancelReason}`]}
              </p>
            )}
          </dd>
        </div>
        <div>
          <dt className="text-sm text-ink-soft">{t.fulfillment}</dt>
          <dd className="text-ink">{order.fulfillment === "PICKUP" ? t.pickup : t.delivery}</dd>
        </div>
        <div>
          <dt className="text-sm text-ink-soft">{t.time}</dt>
          <dd className="text-ink">{order.requestedTime ? formatShopDateTime(order.requestedTime, lang) : t.asap}</dd>
        </div>
        <div className="sm:col-span-2">
          <dt className="text-sm text-ink-soft">{t.orderPlacedAt}</dt>
          <dd className="text-ink">{formatShopDateTime(order.createdAt, lang)}</dd>
        </div>
      </dl>

      <section aria-labelledby="order-items">
        <h2 id="order-items" className="mb-3 font-display text-2xl font-medium text-ink">
          {t.items}
        </h2>
        <ul className="divide-y divide-line border-y border-line">
          {order.items.map((item, index) => (
            <li key={index} className="flex items-baseline justify-between gap-4 py-3">
              <span className="text-ink">
                <span className="tabular-nums">{item.quantity} × </span>
                {pick(item.nameVi, item.nameEn, lang)}
              </span>
              <span className="tabular-nums text-ink">{formatPrice(item.unitPrice * item.quantity, lang)}</span>
            </li>
          ))}
        </ul>
        <dl className="mt-4 space-y-2" data-order-summary>
          <Row label={t.subtotal} value={formatPrice(order.subtotal, lang)} />
          {order.fulfillment === "DELIVERY" && (
            <Row
              label={
                order.distanceMeters !== null
                  ? `${t.deliveryFee} (${formatKm(order.distanceMeters, lang)})`
                  : t.deliveryFee
              }
              value={order.deliveryFee === 0 ? t.deliveryFree : formatPrice(order.deliveryFee, lang)}
            />
          )}
          {order.surcharge > 0 && (
            <Row label={order.surchargeLabel ?? t.deliveryFee} value={formatPrice(order.surcharge, lang)} />
          )}
          <div className="flex items-baseline justify-between gap-4 border-t border-line pt-2">
            <dt className="text-lg font-medium text-ink">{t.total}</dt>
            <dd data-order-total className="text-2xl font-semibold tabular-nums text-brand">
              {formatPrice(order.total, lang)}
            </dd>
          </div>
        </dl>
        <p className="mt-1 text-sm text-ink-soft">{t.totalNote}</p>
        <p className="mt-1 text-sm text-ink-soft">{t.payOnPickup}</p>
      </section>

      <section className="space-y-3">
        <p className="text-ink-soft">{t.keepCode}</p>
        <p className="text-ink-soft">{t.questions}</p>
        {branch && (
          <div className="flex flex-wrap gap-3">
            <a href={`tel:${phoneDigits(branch.phone)}`} className={button}>
              {u.callNow} {branch.phone}
            </a>
            <a href={zaloUrl(branch.zaloPhone ?? branch.phone)} target="_blank" rel="noopener noreferrer" className={button}>
              {u.zaloChat}
            </a>
          </div>
        )}
      </section>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-baseline justify-between gap-4 text-ink">
      <dt>{label}</dt>
      <dd className="tabular-nums">{value}</dd>
    </div>
  );
}

export function OrderConfirmationFallback({ lang }: { lang: Lang }) {
  return (
    <p role="status" className="py-12 text-center text-ink-soft">
      {ui[lang].loading}
    </p>
  );
}
