/**
 * "Đơn gần đây" của khách: chỉ **mã đơn + thời điểm** nằm trong localStorage của chính thiết bị (không tên/SĐT/địa chỉ),
 * để khách mở lại trang theo dõi đơn sau khi đóng trình duyệt. Giữ tối đa 5 đơn trong 7 ngày.
 * Đọc bằng `useSyncExternalStore` (server/hydrate → không có gì; đổi ở tab khác → cập nhật qua sự kiện `storage`).
 */
import { ORDER_CODE_PATTERN } from "@/lib/order-code";

const KEY = "pth-recent-orders-v1";
const MAX = 5;
export const RECENT_ORDER_DAYS = 7;
const TTL_MS = RECENT_ORDER_DAYS * 24 * 60 * 60 * 1000;

export type RecentOrder = { code: string; at: number };

const listeners = new Set<() => void>();

function parse(raw: string | null, now = Date.now()): RecentOrder[] {
  try {
    const list = JSON.parse(raw ?? "[]") as unknown;
    if (!Array.isArray(list)) return [];
    return list
      .filter(
        (o): o is RecentOrder =>
          typeof o === "object" &&
          o !== null &&
          typeof (o as RecentOrder).code === "string" &&
          ORDER_CODE_PATTERN.test((o as RecentOrder).code) &&
          typeof (o as RecentOrder).at === "number" &&
          now - (o as RecentOrder).at < TTL_MS,
      )
      .slice(0, MAX);
  } catch {
    return []; // dữ liệu hỏng → coi như chưa có
  }
}

function readRaw(): string | null {
  try {
    return localStorage.getItem(KEY);
  } catch {
    return null; // bộ nhớ bị chặn (ẩn danh…)
  }
}

/** Ghi nhớ một đơn (đưa lên đầu, bỏ trùng). Gọi khi khách mở trang đơn của mình. */
export function rememberOrder(code: string, at = Date.now()): void {
  if (!ORDER_CODE_PATTERN.test(code)) return;
  const current = parse(readRaw());
  const existing = current.find((o) => o.code === code);
  const next = [{ code, at: existing?.at ?? at }, ...current.filter((o) => o.code !== code)].slice(0, MAX);
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    return;
  }
  listeners.forEach((listener) => listener());
}

export function subscribeRecentOrders(listener: () => void): () => void {
  listeners.add(listener);
  const onStorage = (event: StorageEvent) => {
    if (event.key === KEY) listener();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

/** Snapshot ổn định (chuỗi gốc) cho `useSyncExternalStore`; parse ở component. */
export function recentOrdersSnapshot(): string | null {
  return readRaw();
}

export function parseRecentOrders(raw: string | null): RecentOrder[] {
  return parse(raw);
}
