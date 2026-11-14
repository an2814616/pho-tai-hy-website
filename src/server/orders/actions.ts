"use server";

import { headers } from "next/headers";
import { orderUi } from "@/lib/order-i18n";
import { fieldErrorsOf } from "@/server/menu/schemas";
import { createOrder } from "./create";
import { codeForToken, isRateLimited, recordOrder } from "./guard";
import {
  checkoutSchema,
  isHoneypotFilled,
  readCheckoutForm,
  readLang,
  type OrderFormState,
} from "./schemas";

/** IP khách (sau reverse proxy ở G5 cần cấu hình tin `x-forwarded-for` từ proxy). */
async function clientIp(): Promise<string> {
  const h = await headers();
  return h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || "unknown";
}

/** Khách gửi đơn từ trang giỏ hàng (công khai, không cần đăng nhập). */
export async function placeOrder(_prev: OrderFormState, formData: FormData): Promise<OrderFormState> {
  const lang = readLang(formData);
  const t = orderUi[lang];

  if (isHoneypotFilled(formData)) return { status: "error", message: t.errGeneric };

  const parsed = checkoutSchema(lang).safeParse(readCheckoutForm(formData));
  if (!parsed.success) {
    const fieldErrors = fieldErrorsOf(parsed.error);
    // Lỗi giỏ / token: không có ô nào để đánh dấu → báo chung ở đầu form.
    const message = fieldErrors.cart ?? (fieldErrors.token ? t.errGeneric : t.fixErrors);
    return { status: "error", fieldErrors, message };
  }

  const repeated = codeForToken(parsed.data.token);
  if (repeated) return { status: "success", code: repeated };

  const ip = await clientIp();
  if (isRateLimited(ip)) return { status: "error", message: t.errTooMany };

  try {
    const result = await createOrder(parsed.data, lang);
    if (result.status === "success" && result.code) recordOrder(ip, parsed.data.token, result.code);
    return result;
  } catch (error) {
    console.error("placeOrder failed", error instanceof Error ? error.message : error);
    return { status: "error", message: t.errGeneric };
  }
}
