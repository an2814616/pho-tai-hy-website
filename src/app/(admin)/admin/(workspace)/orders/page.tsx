import type { Metadata } from "next";
import Link from "next/link";
import { AutoRefresh } from "@/components/admin/orders/AutoRefresh";
import { OrderCard } from "@/components/admin/orders/OrderCard";
import { SurchargeButton } from "@/components/admin/orders/SurchargeButton";
import { requireUser } from "@/server/auth/session";
import {
  anonymizeExpiredOrders,
  countOrdersByTab,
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
  const counts = await countOrdersByTab();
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
          className={`inline-flex min-h-10 items-center gap-2 rounded-full px-3.5 text-sm font-medium ring-1 ${
            ordering.orderingEnabled
              ? "bg-emerald-50 text-emerald-800 ring-emerald-200"
              : "bg-stone-100 text-stone-700 ring-stone-200"
          }`}
        >
          <span
            aria-hidden="true"
            className={`size-2 rounded-full ${ordering.orderingEnabled ? "bg-emerald-600" : "bg-stone-400"}`}
          />
          {ordering.orderingEnabled
            ? `Website đang nhận đơn${ordering.deliveryEnabled ? " (mang về + giao)" : " (chỉ mang về)"}`
            : "Website đang TẮT nhận đơn"}
          {user.role === "ADMIN" && (
            <>
              {" · "}
              <Link href="/admin/settings/ordering" className="font-semibold underline underline-offset-2">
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
          className={`flex flex-wrap items-center justify-between gap-3 rounded-xl border p-4 text-sm shadow-xs ${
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

      <nav aria-label="Lọc theo trạng thái" className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 text-sm sm:mx-0 sm:flex-wrap sm:px-0">
        {Object.entries(ORDER_TABS).map(([key, value]) => {
          const active = key === tab;
          return (
            <Link
              key={key}
              href={key === "active" ? "/admin/orders" : `/admin/orders?tab=${key}`}
              aria-current={active ? "page" : undefined}
              className={`flex min-h-11 shrink-0 items-center gap-2 rounded-full px-4 font-medium ${
                active ? "bg-stone-900 text-white" : "bg-white text-stone-700 ring-1 ring-stone-200 hover:bg-stone-100"
              }`}
            >
              {value.label}
              <span
                className={`min-w-6 rounded-full px-1.5 text-center text-xs font-bold tabular-nums ${
                  active
                    ? "bg-white/20 text-white"
                    : key === "active" && counts.active > 0
                      ? "bg-red-700 text-white"
                      : "bg-stone-100 text-stone-600"
                }`}
              >
                {counts[key as keyof typeof counts]}
              </span>
            </Link>
          );
        })}
      </nav>

      {orders.length === 0 ? (
        <div className="rounded-xl border border-dashed border-stone-300 bg-white px-6 py-12 text-center">
          <p className="font-display text-lg text-stone-800">
            {tab === "active" ? "Chưa có đơn nào cần xử lý." : "Không có đơn nào."}
          </p>
          {tab === "active" && (
            <p className="mt-1 text-sm text-stone-500">Đơn mới sẽ tự hiện ở đây – bật chuông để nghe báo.</p>
          )}
        </div>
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
