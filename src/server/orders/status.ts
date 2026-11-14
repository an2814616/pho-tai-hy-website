import type { FulfillmentType, OrderStatus } from "@/generated/prisma/enums";

export const ORDER_STATUSES = ["NEW", "PREPARING", "DELIVERING", "COMPLETED", "CANCELLED"] as const satisfies readonly OrderStatus[];

export const ORDER_STATUS_LABEL: Record<OrderStatus, string> = {
  NEW: "Mới",
  PREPARING: "Đang nấu",
  DELIVERING: "Đang giao",
  COMPLETED: "Hoàn tất",
  CANCELLED: "Đã huỷ",
};

/** Trạng thái còn việc phải làm (tab "Đang xử lý", trang khách tự cập nhật). */
export const ACTIVE_STATUSES = ["NEW", "PREPARING", "DELIVERING"] as const satisfies readonly OrderStatus[];

export const FULFILLMENT_LABEL = { PICKUP: "Mang về", DELIVERY: "Giao tận nơi" } as const;

/**
 * Bước tiếp theo được phép trong CMS. Nhận đơn = bắt đầu nấu (bỏ bước "xác nhận" riêng).
 * Mang về: Mới → Đang nấu → Hoàn tất. Giao: Mới → Đang nấu → Đang giao → Hoàn tất.
 * Huỷ được ở mọi bước trước Hoàn tất. Hoàn tất / Đã huỷ là trạng thái cuối.
 */
export function nextStatuses(status: OrderStatus, fulfillment: FulfillmentType): OrderStatus[] {
  switch (status) {
    case "NEW":
      return ["PREPARING", "CANCELLED"];
    case "PREPARING":
      return [fulfillment === "DELIVERY" ? "DELIVERING" : "COMPLETED", "CANCELLED"];
    case "DELIVERING":
      return ["COMPLETED", "CANCELLED"];
    default:
      return [];
  }
}

/** Nhãn nút chuyển sang `to`. */
export function transitionLabel(to: OrderStatus, fulfillment: FulfillmentType): string {
  switch (to) {
    case "PREPARING":
      return "Nhận đơn – bắt đầu nấu";
    case "DELIVERING":
      return "Bắt đầu giao";
    case "COMPLETED":
      return fulfillment === "DELIVERY" ? "Đã giao xong" : "Khách đã lấy";
    case "CANCELLED":
      return "Huỷ đơn";
    default:
      return ORDER_STATUS_LABEL[to];
  }
}

/** Số ngày giữ dữ liệu cá nhân của khách trong đơn (ADR 0002). */
export const ORDER_RETENTION_DAYS = 90;
