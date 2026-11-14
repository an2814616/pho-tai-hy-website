/**
 * Chống spam đơn hàng (lưu trong bộ nhớ tiến trình – đủ cho 1 máy chủ, khởi động lại thì đếm lại; xem lại ở G5):
 * - Giới hạn số đơn theo IP trong một khoảng thời gian.
 * - Mã `token` của form: gửi lại cùng token (bấm 2 lần, mạng chậm) → trả lại đúng mã đơn cũ, không tạo đơn mới.
 */
const MAX_ORDERS = 5;
const WINDOW_MS = 10 * 60 * 1000;
const TOKEN_TTL_MS = 30 * 60 * 1000;
const MAX_ENTRIES = 5_000;

const byIp = new Map<string, { count: number; resetAt: number }>();
const byToken = new Map<string, { code: string; expiresAt: number }>();

function prune(now: number) {
  if (byIp.size > MAX_ENTRIES) for (const [k, v] of byIp) if (v.resetAt <= now) byIp.delete(k);
  if (byToken.size > MAX_ENTRIES) for (const [k, v] of byToken) if (v.expiresAt <= now) byToken.delete(k);
}

export function isRateLimited(ip: string, now = Date.now()): boolean {
  const entry = byIp.get(ip);
  return Boolean(entry && entry.resetAt > now && entry.count >= MAX_ORDERS);
}

export function recordOrder(ip: string, token: string, code: string, now = Date.now()): void {
  prune(now);
  const entry = byIp.get(ip);
  if (!entry || entry.resetAt <= now) byIp.set(ip, { count: 1, resetAt: now + WINDOW_MS });
  else entry.count += 1;
  byToken.set(token, { code, expiresAt: now + TOKEN_TTL_MS });
}

/** Mã đơn đã tạo bằng token này (gửi trùng), nếu còn hạn. */
export function codeForToken(token: string, now = Date.now()): string | null {
  const entry = byToken.get(token);
  return entry && entry.expiresAt > now ? entry.code : null;
}
