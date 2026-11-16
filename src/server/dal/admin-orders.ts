import type { OrderStatus } from "@/generated/prisma/enums";
import { parseOrderOptions } from "@/lib/menu-options";
import { recordAudit } from "@/server/audit/log";
import { requireUser, type CurrentUser } from "@/server/auth/session";
import { db } from "@/server/db";
import { autoCancelAt, expireUnconfirmedOrders } from "@/server/orders/expire";
import { ACTIVE_STATUSES, ORDER_RETENTION_DAYS, ORDER_STATUSES } from "@/server/orders/status";

/** Tab lọc trên trang Đơn hàng. "active" = Mới + Đang nấu + Đang giao (việc cần làm). */
export const ORDER_TABS = {
  active: { label: "Đang xử lý", statuses: ACTIVE_STATUSES },
  COMPLETED: { label: "Hoàn tất", statuses: ["COMPLETED"] },
  CANCELLED: { label: "Đã huỷ", statuses: ["CANCELLED"] },
  all: { label: "Tất cả", statuses: ORDER_STATUSES },
} as const satisfies Record<string, { label: string; statuses: readonly OrderStatus[] }>;

export type OrderTab = keyof typeof ORDER_TABS;

export function parseOrderTab(value: string | string[] | undefined): OrderTab {
  const v = Array.isArray(value) ? value[0] : value;
  return v && v in ORDER_TABS ? (v as OrderTab) : "active";
}

const LIST_LIMIT = 100;

const orderSelect = {
  id: true,
  code: true,
  status: true,
  fulfillment: true,
  customerName: true,
  customerPhone: true,
  deliveryAddress: true,
  note: true,
  requestedTime: true,
  subtotal: true,
  deliveryLat: true,
  deliveryLng: true,
  distanceMeters: true,
  deliveryFee: true,
  surcharge: true,
  surchargeLabel: true,
  total: true,
  lang: true,
  createdAt: true,
  updatedAt: true,
  statusChangedAt: true,
  cancelReason: true,
  cancelNote: true,
  anonymizedAt: true,
  items: { orderBy: { id: "asc" }, select: { nameVi: true, unitPrice: true, quantity: true, options: true } },
} as const;

type SelectedOrder = NonNullable<Awaited<ReturnType<typeof findOrder>>>;

function findOrder(id: string) {
  return db.order.findUnique({ where: { id }, select: orderSelect });
}

/** Gắn hạn nhận đơn (đơn "Mới") để thẻ đơn hiện "tự huỷ lúc …". */
function withDeadline(order: SelectedOrder, minutes: number) {
  return {
    ...order,
    // Topping / sở thích (ADR 0004): ảnh chụp lúc đặt, đọc an toàn từ JSON.
    items: order.items.map((item) => ({ ...item, options: parseOrderOptions(item.options) })),
    autoCancelAt: order.status === "NEW" ? autoCancelAt(order.createdAt, minutes) : null,
  };
}

/**
 * Đơn theo tab: đang xử lý → cũ nhất trước (làm theo thứ tự); các tab khác → mới nhất trước.
 * Tự huỷ đơn quá hạn nhận trước khi đọc (bước 16c).
 */
export async function getAdminOrders(tab: OrderTab) {
  await requireUser();
  const { minutes } = await expireUnconfirmedOrders();
  const orders = await db.order.findMany({
    where: { status: { in: [...ORDER_TABS[tab].statuses] } },
    orderBy: { createdAt: tab === "active" ? "asc" : "desc" },
    take: LIST_LIMIT,
    select: orderSelect,
  });
  return orders.map((order) => withDeadline(order, minutes));
}

export type AdminOrder = Awaited<ReturnType<typeof getAdminOrders>>[number];

/** Số đơn mỗi tab (hiện trên nút tab). Gọi sau `getAdminOrders` để đã tự huỷ đơn quá hạn. */
export async function countOrdersByTab(): Promise<Record<OrderTab, number>> {
  await requireUser();
  const rows = await db.order.groupBy({ by: ["status"], _count: { _all: true } });
  const byStatus = new Map(rows.map((row) => [row.status, row._count._all]));
  const sum = (statuses: readonly OrderStatus[]) => statuses.reduce((total, s) => total + (byStatus.get(s) ?? 0), 0);
  return {
    active: sum(ORDER_TABS.active.statuses),
    COMPLETED: sum(ORDER_TABS.COMPLETED.statuses),
    CANCELLED: sum(ORDER_TABS.CANCELLED.statuses),
    all: sum(ORDER_TABS.all.statuses),
  };
}

export async function getAdminOrder(id: string): Promise<AdminOrder | null> {
  await requireUser();
  if (id.length > 64) return null;
  const { minutes } = await expireUnconfirmedOrders();
  const order = await findOrder(id);
  return order && withDeadline(order, minutes);
}

/** Phụ phí mưa / cao điểm cho nút bật/tắt trên trang Đơn hàng (ADR 0003 D4). */
export async function getSurchargeSetting() {
  await requireUser();
  return db.siteSetting.findUnique({
    where: { id: "site" },
    select: { surchargeEnabled: true, surchargeAmount: true, surchargeLabelVi: true },
  });
}

/** Số đơn Mới – hiện trên menu CMS (tự huỷ đơn quá hạn trước khi đếm). */
export async function countNewOrders(): Promise<number> {
  return (await newOrdersSnapshot()).count;
}

/** Ảnh chụp đơn Mới cho chuông báo đơn (bước 16d, 21a). Giờ dạng ISO. */
export type NewOrdersSnapshot = {
  count: number;
  /** Giờ đặt của đơn Mới gần nhất – có đơn mới hơn lần trước thì "ting". */
  latest: string | null;
  /** Giờ đặt của đơn Mới chờ lâu nhất – quá vài phút thì nhắc lại. */
  oldest: string | null;
  /** Số phút tự huỷ đơn chưa nhận (0 = tắt). */
  autoCancelMinutes: number;
};

export async function newOrdersSnapshot(): Promise<NewOrdersSnapshot> {
  await requireUser();
  const { minutes } = await expireUnconfirmedOrders();
  const [count, latest, oldest] = await Promise.all([
    db.order.count({ where: { status: "NEW" } }),
    db.order.findFirst({ where: { status: "NEW" }, orderBy: { createdAt: "desc" }, select: { createdAt: true } }),
    db.order.findFirst({ where: { status: "NEW" }, orderBy: { createdAt: "asc" }, select: { createdAt: true } }),
  ]);
  return {
    count,
    latest: latest?.createdAt.toISOString() ?? null,
    oldest: oldest?.createdAt.toISOString() ?? null,
    autoCancelMinutes: minutes,
  };
}

/**
 * Xoá dữ liệu cá nhân của đơn quá 90 ngày (giữ món + tổng tiền). Chạy khi mở trang Đơn hàng;
 * job định kỳ trên VPS để lại G5. Ghi 1 dòng nhật ký nếu có đơn được xử lý.
 */
export async function anonymizeExpiredOrders(user: CurrentUser): Promise<number> {
  const cutoff = new Date(Date.now() - ORDER_RETENTION_DAYS * 24 * 60 * 60 * 1000);
  return db.$transaction(async (tx) => {
    const result = await tx.order.updateMany({
      where: { createdAt: { lt: cutoff }, anonymizedAt: null },
      data: {
        customerName: "",
        customerPhone: "",
        deliveryAddress: null,
        deliveryLat: null,
        deliveryLng: null,
        note: null,
        cancelNote: null,
        anonymizedAt: new Date(),
      },
    });
    if (result.count > 0) {
      await recordAudit(
        user,
        {
          action: "UPDATE",
          entityType: "Order",
          summary: `Tự xoá dữ liệu khách của ${result.count} đơn quá ${ORDER_RETENTION_DAYS} ngày`,
        },
        tx,
      );
    }
    return result.count;
  });
}
