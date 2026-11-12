/**
 * Giới hạn số lần nhập sai mật khẩu hiện tại khi tự đổi mật khẩu (Server Action không đi qua
 * rate limit của Better Auth). Lưu trong bộ nhớ tiến trình: đủ cho 1 máy chủ; khởi động lại thì đếm lại.
 */
const MAX_FAILURES = 5;
const WINDOW_MS = 15 * 60 * 1000;

const failures = new Map<string, { count: number; resetAt: number }>();

/** Số phút còn bị chặn (0 = được thử). */
export function passwordAttemptBlockedMinutes(userId: string, now = Date.now()): number {
  const entry = failures.get(userId);
  if (!entry || entry.resetAt <= now) return 0;
  return entry.count >= MAX_FAILURES ? Math.ceil((entry.resetAt - now) / 60_000) : 0;
}

export function recordPasswordFailure(userId: string, now = Date.now()): void {
  const entry = failures.get(userId);
  if (!entry || entry.resetAt <= now) failures.set(userId, { count: 1, resetAt: now + WINDOW_MS });
  else entry.count += 1;
}

export function clearPasswordFailures(userId: string): void {
  failures.delete(userId);
}
