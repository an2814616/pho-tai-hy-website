import { io } from "next/cache";
import type { CancelReason, OrderStatus } from "@/generated/prisma/enums";
import { db } from "@/server/db";
import { autoCancelAt, expireUnconfirmedOrders } from "@/server/orders/expire";
import { parseOrderOptions, type OrderOptionSnapshot } from "@/lib/menu-options";
import { ORDER_CODE_PATTERN } from "@/server/orders/schemas";

export type PublicOrder = {
  code: string;
  status: OrderStatus;
  /** Lý do huỷ (chỉ mã – khách thấy câu tương ứng; ghi chú nội bộ KHÔNG chọn) */
  cancelReason: CancelReason | null;
  fulfillment: "PICKUP" | "DELIVERY";
  requestedTime: Date | null;
  subtotal: number;
  /** Quãng đường (không toạ độ) + phí đã chốt lúc đặt (ADR 0003) */
  distanceMeters: number | null;
  deliveryFee: number;
  surcharge: number;
  surchargeLabel: string | null;
  total: number;
  createdAt: Date;
  /** Đơn "Mới": quán phải nhận trước lúc này, quá thì tự huỷ. null = đã nhận / tắt tự huỷ */
  confirmBy: Date | null;
  /** Số phút tự huỷ (để nói "trong N phút") */
  autoCancelMinutes: number;
  /** `unitPrice` đã gồm tuỳ chọn; `options` = topping / sở thích đã chọn (ADR 0004) */
  items: { nameVi: string; nameEn: string | null; unitPrice: number; quantity: number; options: OrderOptionSnapshot[] }[];
};

/**
 * Đơn cho trang xác nhận công khai `/dat-hang/[code]`. **Không chọn tên / SĐT / địa chỉ / ghi chú** –
 * ai có mã đơn cũng xem được trang này. Mã sai định dạng → null, không truy vấn DB.
 */
export async function getPublicOrder(code: string): Promise<PublicOrder | null> {
  await io();
  if (!ORDER_CODE_PATTERN.test(code)) return null;
  const { minutes } = await expireUnconfirmedOrders();
  const order = await db.order.findUnique({
    where: { code },
    select: {
      code: true,
      status: true,
      cancelReason: true,
      fulfillment: true,
      requestedTime: true,
      subtotal: true,
      distanceMeters: true,
      deliveryFee: true,
      surcharge: true,
      surchargeLabel: true,
      total: true,
      createdAt: true,
      items: {
        orderBy: { id: "asc" },
        select: { nameVi: true, nameEn: true, unitPrice: true, quantity: true, options: true },
      },
    },
  });
  if (!order) return null;
  return {
    ...order,
    items: order.items.map((item) => ({ ...item, options: parseOrderOptions(item.options) })),
    confirmBy: order.status === "NEW" ? autoCancelAt(order.createdAt, minutes) : null,
    autoCancelMinutes: minutes,
  };
}
