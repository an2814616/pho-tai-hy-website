import type { Metadata } from "next";
import Link from "next/link";
import { AutoRefresh } from "@/components/admin/orders/AutoRefresh";
import { OrderCard } from "@/components/admin/orders/OrderCard";
import { requireUser } from "@/server/auth/session";
import { anonymizeExpiredOrders, getAdminOrders, ORDER_TABS, parseOrderTab } from "@/server/dal/admin-orders";
import { getOrderingSettings } from "@/server/dal/site";

/** Trang CMS đọc DB + phiên lúc request: cho phép chặn chờ khi chuyển trang. */
export const instant = false;

export const metadata: Metadata = { title: "Đơn hàng" };

export default async function OrdersPage({ searchParams }: PageProps<"/admin/orders">) {
  const user = await requireUser();
  const tab = parseOrderTab((await searchParams).tab);
  await anonymizeExpiredOrders(user);
  const [orders, ordering] = await Promise.all([getAdminOrders(tab), getOrderingSettings()]);
  const now = new Date();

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
