import { createHmac, timingSafeEqual } from "node:crypto";

/**
 * Báo giá quãng đường giao hàng (ADR 0003), ký HMAC để trình duyệt không sửa được.
 * Báo giá chỉ chốt QUÃNG ĐƯỜNG (điểm quán → điểm khách); phí + tổng được tính lại từ đó khi tạo đơn,
 * rồi so với tổng khách đã thấy. Không cần lưu DB; khoá suy ra từ BETTER_AUTH_SECRET.
 */
const TTL_MS = 60 * 60 * 1000;

export type DeliveryQuote = {
  lat: number;
  lng: number;
  /** Toạ độ quán lúc báo giá ("lat,lng") – quán đổi vị trí thì báo giá cũ hết hiệu lực */
  origin: string;
  meters: number;
  exp: number;
};

function signingKey(): Buffer {
  const secret = process.env.BETTER_AUTH_SECRET;
  if (!secret) throw new Error("BETTER_AUTH_SECRET is not set");
  return createHmac("sha256", secret).update("pth-delivery-quote-v1").digest();
}

function mac(payload: string): Buffer {
  return createHmac("sha256", signingKey()).update(payload).digest();
}

export function originKey(origin: { lat: number; lng: number }): string {
  return `${origin.lat.toFixed(6)},${origin.lng.toFixed(6)}`;
}

/** Làm tròn 6 chữ số thập phân (~0,1 m) để chữ ký ổn định. */
export function roundCoord(value: number): number {
  return Math.round(value * 1e6) / 1e6;
}

export function signQuote(quote: Omit<DeliveryQuote, "exp">, now = Date.now()): string {
  const payload = Buffer.from(JSON.stringify({ ...quote, exp: now + TTL_MS })).toString("base64url");
  return `${payload}.${mac(payload).toString("base64url")}`;
}

/** Báo giá hợp lệ + còn hạn, hoặc null. */
export function verifyQuote(token: string, now = Date.now()): DeliveryQuote | null {
  const [payload, signature, extra] = token.split(".");
  if (!payload || !signature || extra !== undefined) return null;
  const expected = mac(payload);
  const given = Buffer.from(signature, "base64url");
  if (given.length !== expected.length || !timingSafeEqual(given, expected)) return null;
  try {
    const quote = JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as DeliveryQuote;
    if (typeof quote.meters !== "number" || typeof quote.exp !== "number" || quote.exp <= now) return null;
    return quote;
  } catch {
    return null;
  }
}
