import type { Metadata } from "next";
import Link from "next/link";
import { AutoRefresh } from "@/components/admin/orders/AutoRefresh";
import { OrderCard } from "@/components/admin/orders/OrderCard";
import { SurchargeButton } from "@/components/admin/orders/SurchargeButton";
import { requireUser } from "@/server/auth/session";
import {
  anonymizeExpiredOrders,
  getAdminOrders,
  getSurchargeSetting,
  ORDER_TABS,
  parseOrderTab,
} from "@/server/dal/admin-orders";
import { getOrderingSettings } from "@/server/dal/site";
import { setSurcharge } from "./actions";

/** Trang CMS đọc DB + phiên lúc request: cho phép chặn chờ khi chuyển trang. */
export const instant = false;

export const metadata: Metadata = { title: "Đơn hàng" };

export default async function OrdersPage({ searchParams }: PageProps<"/admin/orders">) {
  const user = await requireUser();
  const tab = parseOrderTab((await searchParams).tab);
  await anonymizeExpiredOrders(user);
  const [orders, ordering, surcharge] = await Promise.all([
    getAdminOrders(tab),
    getOrderingSettings(),
    getSurchargeSetting(),
  ]);
  const now = new Date();
  const surchargeName = surcharge?.surchargeLabelVi || "Phụ phí";
  const surchargeAmount = (surcharge?.surchargeAmount ?? 0).toLocaleString("vi-VN");

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-stone-900">Đơn hàng</h1>
          <AutoRefresh seconds={15} />
        </div>
        <p
          className={`rounded-lg px-3 py-1.5 text-sm font-medium ${
            ordering.orderingEnabled ? "bg-emerald-50 text-emerald-800" : "bg-stone-100 text-stone-700"
          }`}
        >
          {ordering.orderingEnabled
            ? `Website đang nhận đơn${ordering.deliveryEnabled ? " (mang về + giao)" : " (chỉ mang về)"}`
            : "Website đang TẮT nhận đơn"}
          {user.role === "ADMIN" && (
            <>
              {" · "}
              <Link href="/admin/settings/ordering" className="underline">
                Đổi
              </Link>
            </>
          )}
        </p>
      </div>

      {ordering.deliveryEnabled && surcharge && surcharge.surchargeAmount > 0 && (
        <section
          data-surcharge
          aria-label="Phụ phí giao hàng"
          className={`flex flex-wrap items-center justify-between gap-3 rounded-xl border p-3 text-sm ${
            surcharge.surchargeEnabled ? "border-sky-300 bg-sky-50 text-sky-950" : "border-stone-200 bg-white text-stone-700"
          }`}
        >
          <p>
            <span className="font-semibold">
              {surchargeName} {surchargeAmount}đ: {surcharge.surchargeEnabled ? "ĐANG BẬT" : "đang tắt"}
            </span>
            <span className="block text-xs">
              Chỉ áp cho đơn giao đặt sau khi bật; khách thấy dòng phụ phí trước khi đặt. Đơn đã đặt không đổi.
            </span>
          </p>
          <form action={setSurcharge.bind(null, !surcharge.surchargeEnabled)}>
            <SurchargeButton
              turnOn={!surcharge.surchargeEnabled}
              label={surcharge.surchargeEnabled ? "Tắt phụ phí" : `Bật ${surchargeName.toLowerCase()}`}
              confirmText={
                surcharge.surchargeEnabled ? undefined : `Bật ${surchargeName} ${surchargeAmount}đ cho đơn giao mới?`
              }
            />
          </form>
        </section>
      )}

      <nav aria-label="Lọc theo trạng thái" className="flex flex-wrap gap-2 text-sm">
        {Object.entries(ORDER_TABS).map(([key, value]) => {
          const active = key === tab;
          return (
            <Link
              key={key}
              href={key === "active" ? "/admin/orders" : `/admin/orders?tab=${key}`}
              aria-current={active ? "page" : undefined}
              className={`flex min-h-11 items-center rounded-full px-4 ${
                active ? "bg-stone-900 text-white" : "bg-white text-stone-700 ring-1 ring-stone-200 hover:bg-stone-100"
              }`}
            >
              {value.label}
            </Link>
          );
        })}
      </nav>

      {orders.length === 0 ? (
        <p className="rounded-xl border border-dashed border-stone-300 bg-white p-8 text-center text-stone-500">
          {tab === "active" ? "Chưa có đơn nào cần xử lý." : "Không có đơn nào."}
        </p>
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {orders.map((order) => (
            <OrderCard key={order.id} order={order} now={now} />
          ))}
        </div>
      )}
      {tab === "active" && orders.length > 0 && (
        <p className="text-xs text-stone-500">Đơn cũ nhất ở trên cùng. Hiện tối đa 100 đơn.</p>
      )}
    </div>
  );
}
