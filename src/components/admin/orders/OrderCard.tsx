import Link from "next/link";
import { cancelOrder, setOrderStatus } from "@/app/(admin)/admin/(workspace)/orders/actions";
import { phoneDigits, zaloUrl } from "@/lib/branch-links";
import { formatPrice } from "@/lib/i18n";
import { formatKm } from "@/lib/order-pricing";
import type { AdminOrder } from "@/server/dal/admin-orders";
import { CANCEL_REASON_LABEL } from "@/server/orders/cancel";
import { FULFILLMENT_LABEL, nextStatuses, ORDER_STATUS_LABEL, transitionLabel } from "@/server/orders/status";
import { IconBag, IconClock, IconPhone, IconPin, IconScooter } from "../icons";
import { CancelForm } from "./CancelForm";
import { StatusButton } from "./StatusButton";

export const STATUS_CLASS: Record<AdminOrder["status"], string> = {
  NEW: "bg-amber-100 text-amber-900 ring-amber-300",
  PREPARING: "bg-orange-100 text-orange-900 ring-orange-200",
  DELIVERING: "bg-sky-100 text-sky-900 ring-sky-200",
  COMPLETED: "bg-emerald-100 text-emerald-800 ring-emerald-200",
  CANCELLED: "bg-stone-100 text-stone-600 ring-stone-200",
};

/** Chấm màu trong chip + vạch màu mép trái thẻ, theo trạng thái. */
const STATUS_DOT: Record<AdminOrder["status"], string> = {
  NEW: "bg-amber-500",
  PREPARING: "bg-orange-500",
  DELIVERING: "bg-sky-600",
  COMPLETED: "bg-emerald-600",
  CANCELLED: "bg-stone-400",
};
const STATUS_EDGE: Record<AdminOrder["status"], string> = {
  NEW: "before:bg-amber-400",
  PREPARING: "before:bg-orange-400",
  DELIVERING: "before:bg-sky-500",
  COMPLETED: "before:bg-emerald-500",
  CANCELLED: "before:bg-stone-300",
};

/** Chip trạng thái dùng chung (thẻ đơn, trang chi tiết). */
export function StatusChip({ status }: { status: AdminOrder["status"] }) {
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ${STATUS_CLASS[status]}`}>
      <span aria-hidden="true" className={`size-1.5 rounded-full ${STATUS_DOT[status]}`} />
      {ORDER_STATUS_LABEL[status]}
    </span>
  );
}

const timeFormat = new Intl.DateTimeFormat("vi-VN", {
  timeZone: "Asia/Ho_Chi_Minh",
  hour: "2-digit",
  minute: "2-digit",
});
const dayFormat = new Intl.DateTimeFormat("vi-VN", { timeZone: "Asia/Ho_Chi_Minh", day: "2-digit", month: "2-digit" });

/** "14:05" nếu hôm nay, "13/11 14:05" nếu ngày khác (giờ VN). */
function shortTime(date: Date, now: Date): string {
  const sameDay = dayFormat.format(date) === dayFormat.format(now);
  return sameDay ? timeFormat.format(date) : `${dayFormat.format(date)} ${timeFormat.format(date)}`;
}

function ago(date: Date, now: Date): string {
  const minutes = Math.max(0, Math.round((now.getTime() - date.getTime()) / 60_000));
  if (minutes < 1) return "vừa xong";
  if (minutes < 60) return `${minutes} phút trước`;
  const hours = Math.floor(minutes / 60);
  return hours < 24 ? `${hours} giờ trước` : `${Math.floor(hours / 24)} ngày trước`;
}

function MoneyRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-3 text-stone-600">
      <dt>{label}</dt>
      <dd className="tabular-nums">{value}</dd>
    </div>
  );
}

/** Một đơn: thông tin cần để làm món + gọi khách, và nút chuyển trạng thái. `detail` = trang chi tiết. */
export function OrderCard({ order, now, detail = false }: { order: AdminOrder; now: Date; detail?: boolean }) {
  const isNew = order.status === "NEW";
  const anonymized = Boolean(order.anonymizedAt);
  const next = nextStatuses(order.status, order.fulfillment);
  const forward = next.filter((to) => to !== "CANCELLED");
  const inProgress = order.status === "PREPARING" || order.status === "DELIVERING";

  const FulfillmentIcon = order.fulfillment === "DELIVERY" ? IconScooter : IconBag;
  const minutesLeft = order.autoCancelAt ? Math.ceil((order.autoCancelAt.getTime() - now.getTime()) / 60_000) : 0;

  return (
    <article
      data-order={order.code}
      className={`relative overflow-hidden rounded-xl border bg-white p-4 pl-5 shadow-xs before:absolute before:inset-y-0 before:left-0 before:w-1 ${STATUS_EDGE[order.status]} ${
        isNew ? "border-amber-300 ring-2 ring-amber-200/70" : "border-stone-200"
      }`}
    >
      <header className="flex flex-wrap items-center gap-x-3 gap-y-1">
        {detail ? (
          <h1 className="text-2xl tracking-wide text-stone-900">{order.code}</h1>
        ) : (
          <h2 className="font-display text-xl font-semibold tracking-wide">
            <Link href={`/admin/orders/${order.id}`} className="text-stone-900 hover:text-red-700 hover:underline">
              {order.code}
            </Link>
          </h2>
        )}
        <StatusChip status={order.status} />
        <span className="ml-auto text-sm tabular-nums text-stone-500" title={`Đặt lúc ${shortTime(order.createdAt, now)}`}>
          {shortTime(order.createdAt, now)} · {ago(order.createdAt, now)}
        </span>
      </header>
      {(inProgress || order.lang === "en") && (
        <p className="mt-0.5 text-sm text-stone-500">
          {inProgress && `${ORDER_STATUS_LABEL[order.status]} từ ${ago(order.statusChangedAt, now)}`}
          {inProgress && order.lang === "en" && " · "}
          {order.lang === "en" && "khách dùng tiếng Anh"}
        </p>
      )}

      {order.autoCancelAt && (
        <p
          className="mt-2 flex items-center gap-2 rounded-lg bg-amber-50 px-3 py-2 text-sm font-medium text-amber-900"
          data-auto-cancel
        >
          <IconClock className="shrink-0" width={18} height={18} />
          {order.autoCancelAt > now
            ? `Nhận đơn trước ${shortTime(order.autoCancelAt, now)} (còn ${minutesLeft} phút) – quá giờ đơn tự huỷ.`
            : "Đã quá hạn nhận – đơn sẽ tự huỷ."}
        </p>
      )}

      <p className="mt-3 flex items-center gap-2 font-semibold text-stone-900">
        <FulfillmentIcon className="shrink-0 text-red-700" />
        {FULFILLMENT_LABEL[order.fulfillment]} ·{" "}
        {order.requestedTime ? `nhận lúc ${shortTime(order.requestedTime, now)}` : "sớm nhất có thể"}
      </p>

      {anonymized ? (
        <p className="mt-1 text-sm italic text-stone-500">Đã xoá dữ liệu khách (quá 90 ngày).</p>
      ) : (
        <div className="mt-2 space-y-2 text-sm text-stone-800">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <span className="font-medium">{order.customerName}</span>
            <a
              href={`tel:${phoneDigits(order.customerPhone)}`}
              className="inline-flex min-h-10 items-center gap-1.5 rounded-lg px-2.5 font-semibold tabular-nums text-red-700 ring-1 ring-red-200 hover:bg-red-50"
            >
              <IconPhone width={16} height={16} />
              {order.customerPhone}
            </a>
            {detail && (
              <a
                href={zaloUrl(order.customerPhone)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-10 items-center rounded-lg px-2.5 font-semibold text-red-700 ring-1 ring-red-200 hover:bg-red-50"
              >
                Zalo
              </a>
            )}
          </div>
          {order.deliveryAddress && (
            <p className="flex gap-2">
              <IconPin className="mt-0.5 shrink-0 text-stone-500" width={18} height={18} />
              <span>{order.deliveryAddress}</span>
            </p>
          )}
          {order.deliveryLat !== null && order.deliveryLng !== null && (
            <p>
              <a
                href={`https://www.google.com/maps/dir/?api=1&destination=${order.deliveryLat},${order.deliveryLng}&travelmode=two-wheeler`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-11 items-center font-medium text-red-700 underline underline-offset-2"
              >
                Bản đồ chỉ đường tới điểm khách ghim
              </a>
            </p>
          )}
          {order.note && (
            <p className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-amber-950">
              <span className="font-semibold">Ghi chú:</span> {order.note}
            </p>
          )}
        </div>
      )}

      <ul className="mt-3 space-y-1.5 border-t border-stone-100 pt-3 text-sm">
        {order.items.map((item, index) => (
          <li key={index} className="flex items-baseline justify-between gap-3">
            <span className="flex items-baseline gap-2">
              <span className="inline-flex min-w-7 justify-center rounded-md bg-stone-100 px-1.5 text-xs font-bold tabular-nums text-stone-800">
                {item.quantity} ×
              </span>
              <span className="text-stone-900">
                {item.nameVi}
                {item.options.length > 0 && (
                  // Topping / sở thích: in đậm màu đỏ để bếp không bỏ sót.
                  <span className="mt-0.5 block text-[0.8125rem] font-semibold leading-snug text-red-800" data-item-options>
                    + {item.options.map((o) => o.nameVi).join(", ")}
                  </span>
                )}
              </span>
            </span>
            {detail && <span className="tabular-nums text-stone-600">{formatPrice(item.unitPrice * item.quantity, "vi")}</span>}
          </li>
        ))}
      </ul>
      <dl className="mt-3 space-y-1 border-t border-stone-100 pt-3 text-sm" data-order-money>
        {(order.fulfillment === "DELIVERY" || order.surcharge > 0) && (
          <>
            <MoneyRow label="Tiền món" value={formatPrice(order.subtotal, "vi")} />
            {order.fulfillment === "DELIVERY" && (
              <MoneyRow
                label={`Phí giao${order.distanceMeters !== null ? ` (${formatKm(order.distanceMeters, "vi")})` : ""}`}
                value={order.deliveryFee === 0 ? "Miễn phí" : formatPrice(order.deliveryFee, "vi")}
              />
            )}
            {order.surcharge > 0 && (
              <MoneyRow label={order.surchargeLabel ?? "Phụ phí"} value={formatPrice(order.surcharge, "vi")} />
            )}
          </>
        )}
        <div className="flex items-baseline justify-between gap-3">
          <dt className="text-stone-600">Tổng thu khách (đã chốt khi đặt)</dt>
          <dd className="text-lg font-bold tabular-nums text-stone-900">{formatPrice(order.total, "vi")}</dd>
        </div>
      </dl>

      {order.status === "CANCELLED" && order.cancelReason && (
        <p className="mt-3 rounded-lg bg-stone-100 px-3 py-2 text-sm text-stone-700" data-cancel-reason>
          Lý do huỷ: <span className="font-medium">{CANCEL_REASON_LABEL[order.cancelReason]}</span>
          {order.cancelNote && ` – ${order.cancelNote}`}
        </p>
      )}

      {forward.length > 0 && (
        <div className="mt-4 grid gap-2 sm:flex sm:flex-wrap">
          {forward.map((to) => (
            <form key={to} action={setOrderStatus.bind(null, order.id, order.status, to)} className="grid sm:block">
              <StatusButton
                label={transitionLabel(to, order.fulfillment)}
                orderCode={order.code}
                tone={to === "COMPLETED" ? "neutral" : "primary"}
              />
            </form>
          ))}
        </div>
      )}
      {next.includes("CANCELLED") && (
        <CancelForm action={cancelOrder} orderId={order.id} orderCode={order.code} from={order.status} />
      )}
    </article>
  );
}
