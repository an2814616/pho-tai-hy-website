import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AutoRefresh } from "@/components/admin/orders/AutoRefresh";
import { OrderCard } from "@/components/admin/orders/OrderCard";
import { getAdminOrder } from "@/server/dal/admin-orders";

/** Trang CMS đọc DB + phiên lúc request: cho phép chặn chờ khi chuyển trang. */
export const instant = false;

export const metadata: Metadata = { title: "Chi tiết đơn" };

const fullTime = new Intl.DateTimeFormat("vi-VN", {
  timeZone: "Asia/Ho_Chi_Minh",
  dateStyle: "short",
  timeStyle: "short",
});

export default async function OrderDetailPage({ params }: PageProps<"/admin/orders/[id]">) {
  const { id } = await params;
  const order = await getAdminOrder(id);
  if (!order) notFound();

  return (
    <div className="max-w-2xl space-y-4">
      <Link
        href="/admin/orders"
        className="inline-flex min-h-11 items-center gap-1.5 text-sm font-medium text-stone-600 hover:text-stone-900"
      >
        <span aria-hidden="true">←</span> Danh sách đơn
      </Link>
      <OrderCard order={order} now={new Date()} detail />
      <p className="text-xs text-stone-500">
        Cập nhật lần cuối {fullTime.format(order.updatedAt)}. Khách xem trạng thái tại{" "}
        <a href={`/dat-hang/${order.code}`} target="_blank" rel="noopener noreferrer" className="underline">
          /dat-hang/{order.code}
        </a>
        .
      </p>
      <AutoRefresh seconds={15} />
    </div>
  );
}
