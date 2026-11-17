/**
 * Giới hạn số lần gọi Google Maps theo IP (trong bộ nhớ tiến trình, như src/server/orders/guard.ts) – mỗi lần gọi
 * tốn phí, chặn người / bot gọi liên tục. Gõ tìm địa chỉ đã được trình duyệt chờ 400 ms giữa các lần.
 */
const MAX_CALLS = 60;
const WINDOW_MS = 10 * 60 * 1000;
const MAX_ENTRIES = 5_000;

const byIp = new Map<string, { count: number; resetAt: number }>();

/** Ghi nhận 1 lần gọi; trả về true nếu IP đã vượt giới hạn (KHÔNG được gọi Google Maps). */
export function hitMapLimit(ip: string, now = Date.now()): boolean {
  if (byIp.size > MAX_ENTRIES) for (const [k, v] of byIp) if (v.resetAt <= now) byIp.delete(k);
  const entry = byIp.get(ip);
  if (!entry || entry.resetAt <= now) {
    byIp.set(ip, { count: 1, resetAt: now + WINDOW_MS });
    return false;
  }
  entry.count += 1;
  return entry.count > MAX_CALLS;
}
