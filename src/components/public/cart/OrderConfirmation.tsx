import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { formatPhone, phoneDigits, zaloUrl } from "@/lib/branch-links";
import { formatShopDateTime, formatShopTime } from "@/lib/hours";
import { formatPrice, pick, ui, type Lang } from "@/lib/i18n";
import { orderUi } from "@/lib/order-i18n";
import { formatKm } from "@/lib/order-pricing";
import { getMainBranch } from "@/server/dal/branch";
import { getPublicOrder } from "@/server/dal/orders";
import { BagIcon, ChatIcon, ClockIcon, PhoneIcon, ScooterIcon } from "../icons";
import { CopyCodeButton } from "./CopyCodeButton";
import { OrderAutoRefresh } from "./OrderAutoRefresh";
import { OrderProgress } from "./OrderProgress";
import { RememberOrder } from "./RecentOrders";

/** Trang theo dõi đơn (gọi trong `<Suspense>`). Không hiện tên / SĐT / địa chỉ khách – ai có mã cũng xem được. */
export async function OrderConfirmation({ params, lang }: { params: Promise<{ code: string }>; lang: Lang }) {
  const { code } = await params;
  const [order, branch] = await Promise.all([getPublicOrder(decodeURIComponent(code)), getMainBranch()]);
  if (!order) notFound();

  const t = orderUi[lang];
  const u = ui[lang];
  const statusKey = `status${order.status}` as const;
  const cancelled = order.status === "CANCELLED";
  const active = order.status === "NEW" || order.status === "PREPARING" || order.status === "DELIVERING";
  const delivery = order.fulfillment === "DELIVERY";
  const FulfillmentIcon = delivery ? ScooterIcon : BagIcon;

  const hint =
    order.status === "PREPARING"
      ? delivery
        ? t.hintPreparingDelivery
        : t.hintPreparingPickup
      : order.status === "DELIVERING"
        ? t.hintDelivering
        : order.status === "COMPLETED"
          ? t.hintCompleted
          : null;

  return (
    <div className="max-w-2xl space-y-6">
      {active && <OrderAutoRefresh seconds={20} />}
      <RememberOrder code={order.code} />

      {/* Trạng thái + tiến trình */}
      <section
        aria-labelledby="order-status"
        className={`relative overflow-hidden rounded-lg bg-card p-5 shadow-lift ring-1 md:p-7 ${
          cancelled ? "ring-paper/15" : "ring-brass-light/20 before:absolute before:inset-x-0 before:top-0 before:h-1 before:bg-brand"
        }`}
      >
        <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-2">
          <div>
            <p className="text-sm text-paper/75">{t.orderCode}</p>
            <p className="font-display text-[1.75rem] font-medium tracking-wide text-paper md:text-4xl">{order.code}</p>
          </div>
          <CopyCodeButton code={order.code} lang={lang} />
        </div>

        <div className="mt-5 border-t border-paper/15 pt-5">
          <h2
            id="order-status"
            data-order-status={order.status}
            aria-live="polite"
            className={`font-display text-2xl font-medium leading-snug md:text-[1.75rem] ${
              cancelled ? "text-paper" : "text-brass-light"
            }`}
          >
            {t[statusKey]}
          </h2>

          {order.status === "NEW" && (
            <div className="mt-2 space-y-2">
              <p className="text-paper">{t.orderThanks}</p>
              {order.confirmBy && (
                <p
                  className="flex gap-2 rounded-md bg-brass/10 px-3 py-2.5 text-sm text-brass-light"
                  data-confirm-by
                >
                  <ClockIcon width={18} height={18} className="mt-px shrink-0" />
                  <span>
                    {t.confirmBy
                      .replace("{minutes}", String(order.autoCancelMinutes))
                      .replace("{time}", formatShopTime(order.confirmBy))}
                  </span>
                </p>
              )}
            </div>
          )}
          {hint && <p className="mt-2 text-paper">{hint}</p>}
          {cancelled && order.cancelReason && (
            <p className="mt-3 rounded-md bg-paper/10 px-3 py-2.5 text-paper" data-cancel-reason>
              {t[`cancel${order.cancelReason}`]}
            </p>
          )}

          {order.status !== "CANCELLED" && (
            <div className="mt-6">
              <OrderProgress status={order.status} fulfillment={order.fulfillment} lang={lang} />
            </div>
          )}
        </div>
      </section>

      {/* Hoá đơn */}
      <section
        aria-labelledby="order-items"
        className="rounded-lg bg-card p-5 shadow-card ring-1 ring-paper/10 md:p-7"
      >
        <h2 id="order-items" className="font-display text-2xl font-medium text-paper">
          {t.receipt}
        </h2>

        <dl className="mt-4 grid grid-cols-2 gap-3 text-sm sm:grid-cols-3">
          <Meta icon={<FulfillmentIcon width={18} height={18} />} label={t.fulfillment}>
            {delivery ? t.delivery : t.pickup}
          </Meta>
          <Meta icon={<ClockIcon width={18} height={18} />} label={t.time}>
            {order.requestedTime ? formatShopDateTime(order.requestedTime, lang) : t.asap}
          </Meta>
          <Meta label={t.orderPlacedAt} className="col-span-2 sm:col-span-1">
            {formatShopDateTime(order.createdAt, lang)}
          </Meta>
        </dl>

        <h3 className="sr-only">{t.items}</h3>
        <ul className="mt-5 divide-y divide-paper/10 border-y border-paper/15">
          {order.items.map((item, index) => (
            <li key={index} className="flex items-baseline justify-between gap-4 py-3">
              <span className="flex items-baseline gap-2.5 text-paper">
                <span className="inline-flex min-w-8 justify-center rounded-sm bg-paper/10 px-1.5 text-sm font-semibold tabular-nums">
                  {item.quantity}×
                </span>
                <span>
                  {pick(item.nameVi, item.nameEn, lang)}
                  {item.options.length > 0 && (
                    <span className="block text-sm leading-snug text-paper/75" data-item-options>
                      + {item.options.map((o) => pick(o.nameVi, o.nameEn, lang)).join(", ")}
                    </span>
                  )}
                </span>
              </span>
              <span className="shrink-0 tabular-nums text-paper">{formatPrice(item.unitPrice * item.quantity, lang)}</span>
            </li>
          ))}
        </ul>

        <dl className="mt-4 space-y-2" data-order-summary>
          <Row label={t.subtotal} value={formatPrice(order.subtotal, lang)} />
          {delivery && (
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
          <div className="flex items-baseline justify-between gap-4 border-t border-paper/15 pt-3">
            <dt className="text-lg font-medium text-paper">{t.total}</dt>
            <dd data-order-total className="text-2xl font-semibold tabular-nums text-brass-light">
              {formatPrice(order.total, lang)}
            </dd>
          </div>
        </dl>
        <div className="mt-3 space-y-1 text-sm text-paper/75">
          <p>{t.totalNote}</p>
          <p>{t.payOnPickup}</p>
        </div>
      </section>

      {/* Hỗ trợ */}
      <section aria-labelledby="order-help" className="space-y-3">
        <h2 id="order-help" className="font-display text-xl font-medium text-paper">
          {t.help}
        </h2>
        <p className="text-paper/75">
          {t.questions} {t.keepCode}
        </p>
        {branch && (
          <div className="grid gap-3 sm:flex sm:flex-wrap">
            <a
              href={`tel:${phoneDigits(branch.phone)}`}
              className="inline-flex min-h-12 items-center justify-center gap-2 rounded-sm bg-brand px-5 font-medium text-paper shadow-card transition-[background-color,scale] duration-150 hover:bg-brand-dark active:scale-[0.97]"
            >
              <PhoneIcon />
              {u.callNow} {formatPhone(branch.phone)}
            </a>
            <a
              href={zaloUrl(branch.zaloPhone ?? branch.phone)}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-12 items-center justify-center gap-2 rounded-sm bg-card px-5 font-medium text-brass-light shadow-card ring-1 ring-brass-light transition-[color,background-color,scale] duration-150 hover:bg-brand hover:text-paper active:scale-[0.97]"
            >
              <ChatIcon />
              {u.zaloChat}
            </a>
          </div>
        )}
      </section>
    </div>
  );
}

function Meta({
  icon,
  label,
  className = "",
  children,
}: {
  icon?: ReactNode;
  label: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div className={`rounded-md bg-paper/[0.06] px-3 py-2.5 ${className}`}>
      <dt className="flex items-center gap-1.5 text-paper/75">
        {icon}
        {label}
      </dt>
      <dd className="mt-0.5 font-medium text-paper">{children}</dd>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-baseline justify-between gap-4 text-paper">
      <dt>{label}</dt>
      <dd className="tabular-nums">{value}</dd>
    </div>
  );
}

export function OrderConfirmationFallback({ lang }: { lang: Lang }) {
  return (
    <p role="status" className="py-12 text-center text-paper/75">
      {ui[lang].loading}
    </p>
  );
}
