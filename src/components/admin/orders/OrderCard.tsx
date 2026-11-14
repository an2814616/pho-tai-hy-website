import Link from "next/link";
import { cancelOrder, setOrderStatus } from "@/app/(admin)/admin/(workspace)/orders/actions";
import { phoneDigits, zaloUrl } from "@/lib/branch-links";
import { formatPrice } from "@/lib/i18n";
import { formatKm } from "@/lib/order-pricing";
import type { AdminOrder } from "@/server/dal/admin-orders";
import { CANCEL_REASON_LABEL } from "@/server/orders/cancel";
import { FULFILLMENT_LABEL, nextStatuses, ORDER_STATUS_LABEL, transitionLabel } from "@/server/orders/status";
import { CancelForm } from "./CancelForm";
import { StatusButton } from "./StatusButton";

export const STATUS_CLASS: Record<AdminOrder["status"], string> = {
  NEW: "bg-amber-100 text-amber-900",
  PREPARING: "bg-orange-100 text-orange-900",
  DELIVERING: "bg-sky-100 text-sky-800",
  COMPLETED: "bg-emerald-100 text-emerald-800",
  CANCELLED: "bg-stone-200 text-stone-700",
};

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
    <div className="flex justify-between text-stone-600">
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

  return (
    <article
      data-order={order.code}
      className={`rounded-xl border bg-white p-4 ${isNew ? "border-amber-400 ring-2 ring-amber-200" : "border-stone-200"}`}
    >
      <header className="flex flex-wrap items-center gap-x-3 gap-y-1">
        {detail ? (
          <h1 className="text-2xl font-bold tracking-wide text-stone-900">{order.code}</h1>
        ) : (
          <h2 className="text-lg font-bold tracking-wide">
            <Link href={`/admin/orders/${order.id}`} className="text-stone-900 hover:text-red-700 hover:underline">
              {order.code}
            </Link>
          </h2>
        )}
        <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${STATUS_CLASS[order.status]}`}>
          {ORDER_STATUS_LABEL[order.status]}
        </span>
        <span className="text-sm text-stone-500">
          Đặt {shortTime(order.createdAt, now)} · {ago(order.createdAt, now)}
          {inProgress && ` · ${ORDER_STATUS_LABEL[order.status].toLowerCase()} từ ${ago(order.statusChangedAt, now)}`}
          {order.lang === "en" && " · khách dùng tiếng Anh"}
        </span>
      </header>

      {order.autoCancelAt && (
        <p className="mt-1 text-sm font-medium text-amber-900" data-auto-cancel>
          {order.autoCancelAt > now
            ? `Nhận đơn trước ${shortTime(order.autoCancelAt, now)} (còn ${Math.ceil((order.autoCancelAt.getTime() - now.getTime()) / 60_000)} phút) – quá giờ đơn tự huỷ.`
            : "Đã quá hạn nhận – đơn sẽ tự huỷ."}
        </p>
      )}

      <p className="mt-2 font-semibold text-stone-900">
        {FULFILLMENT_LABEL[order.fulfillment]} ·{" "}
        {order.requestedTime ? `nhận lúc ${shortTime(order.requestedTime, now)}` : "sớm nhất có thể"}
      </p>

      {anonymized ? (
        <p className="mt-1 text-sm italic text-stone-500">Đã xoá dữ liệu khách (quá 90 ngày).</p>
      ) : (
        <div className="mt-1 space-y-1 text-sm text-stone-800">
          <p>
            <span className="font-medium">{order.customerName}</span> ·{" "}
            <a href={`tel:${phoneDigits(order.customerPhone)}`} className="font-medium text-red-700 underline underline-offset-2">
              {order.customerPhone}
            </a>
            {detail && (
              <>
                {" · "}
                <a href={zaloUrl(order.customerPhone)} target="_blank" rel="noopener noreferrer" className="text-red-700 underline underline-offset-2">
                  Zalo
                </a>
              </>
            )}
          </p>
          {order.deliveryAddress && <p>📍 {order.deliveryAddress}</p>}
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
          {order.note && <p className="rounded bg-amber-50 px-2 py-1">Ghi chú: {order.note}</p>}
        </div>
      )}

      <ul className="mt-3 space-y-0.5 border-t border-stone-100 pt-2 text-sm">
        {order.items.map((item, index) => (
          <li key={index} className="flex justify-between gap-3">
            <span>
              <span className="font-semibold tabular-nums">{item.quantity} ×</span> {item.nameVi}
            </span>
            {detail && <span className="tabular-nums text-stone-600">{formatPrice(item.unitPrice * item.quantity, "vi")}</span>}
          </li>
        ))}
      </ul>
      <dl className="mt-2 space-y-0.5 border-t border-stone-100 pt-2 text-sm" data-order-money>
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
        <div className="flex justify-between">
          <dt className="text-stone-600">Tổng thu khách (đã chốt khi đặt)</dt>
          <dd className="font-bold tabular-nums text-stone-900">{formatPrice(order.total, "vi")}</dd>
        </div>
      </dl>

      {order.status === "CANCELLED" && order.cancelReason && (
        <p className="mt-3 rounded bg-stone-100 px-2 py-1 text-sm text-stone-700" data-cancel-reason>
          Lý do huỷ: <span className="font-medium">{CANCEL_REASON_LABEL[order.cancelReason]}</span>
          {order.cancelNote && ` – ${order.cancelNote}`}
        </p>
      )}

      {forward.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-2">
          {forward.map((to) => (
            <form key={to} action={setOrderStatus.bind(null, order.id, order.status, to)}>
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
