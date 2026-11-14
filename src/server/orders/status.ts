import type { OrderStatus } from "@/generated/prisma/enums";

export const ORDER_STATUS_LABEL: Record<OrderStatus, string> = {
  NEW: "Mới",
  CONFIRMED: "Đã xác nhận",
  COMPLETED: "Hoàn tất",
  CANCELLED: "Đã huỷ",
};

export const FULFILLMENT_LABEL = { PICKUP: "Mang về", DELIVERY: "Giao tận nơi" } as const;

/** Chuyển trạng thái được phép trong CMS. Hoàn tất / Đã huỷ là trạng thái cuối. */
export const ORDER_TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  NEW: ["CONFIRMED", "CANCELLED"],
  CONFIRMED: ["COMPLETED", "CANCELLED"],
  COMPLETED: [],
  CANCELLED: [],
};

/** Nhãn nút cho từng trạng thái đích. */
export const TRANSITION_LABEL: Record<OrderStatus, string> = {
  NEW: "Mở lại",
  CONFIRMED: "Xác nhận",
  COMPLETED: "Hoàn tất",
  CANCELLED: "Huỷ đơn",
};

/** Số ngày giữ dữ liệu cá nhân của khách trong đơn (ADR 0002). */
export const ORDER_RETENTION_DAYS = 90;
