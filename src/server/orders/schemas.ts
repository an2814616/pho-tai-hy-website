import { z } from "zod";
import type { Lang } from "@/lib/i18n";
import { orderUi } from "@/lib/order-i18n";
import type { DeliveryPricing, OrderTotals } from "@/lib/order-pricing";
import { MAX_LINES, MAX_QTY } from "@/components/public/cart/limits";
import { lineKey, MAX_OPTIONS_PER_LINE } from "@/lib/menu-options";

/** Kết quả trả về cho form đặt hàng (`useActionState`). */
export type OrderFormState = {
  status: "idle" | "error" | "success";
  message?: string;
  fieldErrors?: Partial<Record<string, string>>;
  /** Thành công: mã đơn để chuyển sang trang xác nhận */
  code?: string;
  /** Dòng giỏ (khoá `lineKey`) có món hết / bị ẩn / tuỳ chọn không còn hợp lệ – client bỏ khỏi giỏ */
  removedLines?: string[];
  /** Dòng giỏ đổi tên / đơn giá (gồm tuỳ chọn) – client cập nhật giỏ */
  updatedLines?: { key: string; nameVi: string; nameEn: string | null; price: number }[];
  /** Tổng tiền tính lại khác tổng khách đã thấy – client hiện tổng mới + bảng giá hiện tại */
  totals?: OrderTotals;
  pricing?: DeliveryPricing;
  /** Báo giá quãng đường hết hạn / không hợp lệ – client báo giá lại điểm đang ghim */
  quoteExpired?: boolean;
};

export const INITIAL_ORDER_STATE: OrderFormState = { status: "idle" };

/** "0901 234 567", "+84 90-123-4567" → "0901234567"; số di động / cố định VN 10–11 số. */
export function normalizePhone(value: string): string {
  return value.replace(/[\s.\-()]/g, "").replace(/^\+?84/, "0");
}

const cartLine = z.object({
  slug: z.string().min(1).max(200),
  qty: z.number().int().min(1).max(MAX_QTY),
  /** Đơn giá khách đang thấy (gồm tuỳ chọn) – chỉ để phát hiện đổi giá; máy chủ luôn dùng giá trong DB */
  price: z.number().int().min(0),
  /** Id tuỳ chọn (topping / sở thích – ADR 0004); máy chủ kiểm tra lại thuộc món, còn bán, đúng số tối đa */
  options: z.array(z.string().min(1).max(40)).max(MAX_OPTIONS_PER_LINE).default([]),
});

/** Schema form đặt hàng; thông báo lỗi theo ngôn ngữ khách đang dùng. */
export function checkoutSchema(lang: Lang) {
  const t = orderUi[lang];
  return z
    .object({
      fulfillment: z.enum(["PICKUP", "DELIVERY"], { error: t.errGeneric }),
      customerName: z.string().trim().min(2, t.errName).max(60, t.errName),
      customerPhone: z
        .string()
        .transform(normalizePhone)
        .pipe(z.string().regex(/^0\d{9,10}$/, t.errPhone)),
      deliveryAddress: z.string().trim().max(200, t.errAddress),
      note: z
        .string()
        .trim()
        .max(300, t.errNote)
        .transform((v) => v || null),
      /** "asap" hoặc "HH:MM" – đối chiếu lại với khung giờ máy chủ tính */
      time: z.string().regex(/^(asap|\d{2}:\d{2})$/, t.errTime),
      consent: z.literal(true, { error: t.errConsent }),
      cart: z.array(cartLine, { error: t.errCart }).min(1, t.errCart).max(MAX_LINES, t.errCart),
      /** Mã chống gửi trùng do form tạo mỗi lần mở */
      token: z.uuid(),
      /** Báo giá quãng đường đã ký (src/server/orders/quote.ts) – bắt buộc khi giao */
      quote: z.string().max(1000),
      /** Tổng tiền khách đang thấy trên nút đặt – máy chủ tính lại, khác thì KHÔNG tạo đơn */
      expectedTotal: z.number({ error: t.errGeneric }).int().min(0),
    })
    .superRefine((data, ctx) => {
      if (data.fulfillment === "DELIVERY" && data.deliveryAddress.length < 5) {
        ctx.addIssue({ code: "custom", path: ["deliveryAddress"], message: t.errAddress });
      }
      if (data.fulfillment === "DELIVERY" && !data.quote) {
        ctx.addIssue({ code: "custom", path: ["location"], message: t.errLocation });
      }
      const keys = new Set(data.cart.map((line) => lineKey(line.slug, line.options)));
      if (keys.size !== data.cart.length || data.cart.some((line) => new Set(line.options).size !== line.options.length)) {
        ctx.addIssue({ code: "custom", path: ["cart"], message: t.errCart });
      }
    });
}

export type CheckoutInput = z.infer<ReturnType<typeof checkoutSchema>>;

function text(formData: FormData, key: string): string {
  const value = formData.get(key);
  return typeof value === "string" ? value : "";
}

/** Đọc FormData thô; giỏ gửi lên dạng JSON trong ô ẩn `cart`. */
export function readCheckoutForm(formData: FormData) {
  let cart: unknown = null;
  try {
    cart = JSON.parse(text(formData, "cart"));
  } catch {
    cart = null;
  }
  return {
    fulfillment: text(formData, "fulfillment"),
    customerName: text(formData, "customerName"),
    customerPhone: text(formData, "customerPhone"),
    deliveryAddress: text(formData, "deliveryAddress"),
    note: text(formData, "note"),
    time: text(formData, "time") || "asap",
    consent: formData.get("consent") === "on",
    cart,
    token: text(formData, "token"),
    quote: text(formData, "quote"),
    expectedTotal: /^\d{1,10}$/.test(text(formData, "expectedTotal")) ? Number(text(formData, "expectedTotal")) : NaN,
  };
}

export function readLang(formData: FormData): Lang {
  return formData.get("lang") === "en" ? "en" : "vi";
}

/** Ô bẫy: người thật không thấy nên để trống; bot hay điền. */
export function isHoneypotFilled(formData: FormData): boolean {
  return text(formData, "website").trim() !== "";
}

/** Mã đơn trong URL – định nghĩa ở `@/lib/order-code` (dùng chung với form tra cứu đơn phía khách). */
export { ORDER_CODE_PATTERN } from "@/lib/order-code";
