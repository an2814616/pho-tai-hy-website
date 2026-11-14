import { io } from "next/cache";
import { db } from "@/server/db";
import { ORDER_CODE_PATTERN } from "@/server/orders/schemas";

export type PublicOrder = {
  code: string;
  status: "NEW" | "CONFIRMED" | "COMPLETED" | "CANCELLED";
  fulfillment: "PICKUP" | "DELIVERY";
  requestedTime: Date | null;
  subtotal: number;
  createdAt: Date;
  items: { nameVi: string; nameEn: string | null; unitPrice: number; quantity: number }[];
};

/**
 * Đơn cho trang xác nhận công khai `/dat-hang/[code]`. **Không chọn tên / SĐT / địa chỉ / ghi chú** –
 * ai có mã đơn cũng xem được trang này. Mã sai định dạng → null, không truy vấn DB.
 */
export async function getPublicOrder(code: string): Promise<PublicOrder | null> {
  await io();
  if (!ORDER_CODE_PATTERN.test(code)) return null;
  return db.order.findUnique({
    where: { code },
    select: {
      code: true,
      status: true,
      fulfillment: true,
      requestedTime: true,
      subtotal: true,
      createdAt: true,
      items: {
        orderBy: { id: "asc" },
        select: { nameVi: true, nameEn: true, unitPrice: true, quantity: true },
      },
    },
  });
}
