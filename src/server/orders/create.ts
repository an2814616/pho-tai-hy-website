import { randomInt } from "node:crypto";
import { Prisma } from "@/generated/prisma/client";
import { isOpenAt } from "@/lib/hours";
import type { Lang } from "@/lib/i18n";
import { orderUi } from "@/lib/order-i18n";
import { formatKm, isWithinRange, orderTotals } from "@/lib/order-pricing";
import { pickupSlots } from "@/lib/order-slots";
import { readMainBranch } from "@/server/dal/branch";
import { db } from "@/server/db";
import { deliveryReady, pricingSelect, readShopOrigin, toDeliveryPricing } from "./pricing";
import { originKey, verifyQuote, type DeliveryQuote } from "./quote";
import type { CheckoutInput, OrderFormState } from "./schemas";

const CODE_ALPHABET = "23456789ABCDEFGHJKMNPQRSTUVWXYZ";

function newOrderCode(): string {
  let suffix = "";
  for (let i = 0; i < 6; i++) suffix += CODE_ALPHABET[randomInt(CODE_ALPHABET.length)];
  return `TH-${suffix}`;
}

function isUniqueViolation(error: unknown): boolean {
  return error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002";
}

/**
 * Tạo đơn từ dữ liệu đã qua Zod. Kiểm tra lại mọi thứ trên máy chủ:
 * công tắc nhận đơn / giao hàng, quán đang mở, giờ nhận còn hợp lệ, món còn bán và **giá lấy từ DB**.
 * Món hết / đổi giá → trả lỗi kèm danh sách để client cập nhật giỏ, khách xem lại rồi gửi lần nữa.
 * ADR 0003: đơn giao cần báo giá quãng đường đã ký; phí giao + phụ phí + tổng tính lại trên máy chủ và phải
 * khớp tổng khách đã thấy (`expectedTotal`), rồi được lưu cố định vào đơn.
 */
export async function createOrder(input: CheckoutInput, lang: Lang, now = new Date()): Promise<OrderFormState> {
  const t = orderUi[lang];

  const settings = await db.siteSetting.findUnique({
    where: { id: "site" },
    select: { orderingEnabled: true, deliveryEnabled: true, ...pricingSelect },
  });
  if (!settings?.orderingEnabled) return { status: "error", message: t.orderingOff };
  const pricing = toDeliveryPricing(settings);

  // Giao hàng: báo giá quãng đường phải hợp lệ (chữ ký, còn hạn, đúng vị trí quán hiện tại) và trong bán kính.
  let quote: DeliveryQuote | null = null;
  if (input.fulfillment === "DELIVERY") {
    const origin = await readShopOrigin();
    if (!deliveryReady(settings.deliveryEnabled, origin)) {
      return { status: "error", fieldErrors: { fulfillment: t.errDeliveryOff }, message: t.fixErrors };
    }
    quote = verifyQuote(input.quote, now.getTime());
    if (!quote || quote.origin !== originKey(origin!)) {
      return { status: "error", message: t.errQuoteExpired, quoteExpired: true };
    }
    if (!isWithinRange(quote.meters, pricing)) {
      const message = t.errOutOfRange
        .replace("{km}", formatKm(quote.meters, lang))
        .replace("{maxKm}", formatKm(pricing.maxMeters, lang));
      return { status: "error", fieldErrors: { location: message }, message: t.fixErrors };
    }
  }

  const branch = await readMainBranch();
  if (!branch || !isOpenAt(branch.openingHours, branch.specialHours, now)) {
    return { status: "error", message: t.shopClosed };
  }

  let requestedTime: Date | null = null;
  if (input.time !== "asap") {
    const slot = pickupSlots(branch.openingHours, branch.specialHours, now).find((s) => s.value === input.time);
    if (!slot) return { status: "error", fieldErrors: { time: t.errTime }, message: t.fixErrors };
    requestedTime = slot.at;
  }

  const rows = await db.menuItem.findMany({
    where: { slug: { in: input.cart.map((line) => line.slug) }, isActive: true, category: { isActive: true } },
    select: { id: true, slug: true, nameVi: true, nameEn: true, price: true, isAvailable: true },
  });
  const bySlug = new Map(rows.map((row) => [row.slug, row]));

  const removedSlugs: string[] = [];
  const updatedItems: NonNullable<OrderFormState["updatedItems"]> = [];
  for (const line of input.cart) {
    const row = bySlug.get(line.slug);
    if (!row || !row.isAvailable) removedSlugs.push(line.slug);
    else if (row.price !== line.price) {
      updatedItems.push({ slug: row.slug, nameVi: row.nameVi, nameEn: row.nameEn, price: row.price });
    }
  }
  if (removedSlugs.length > 0 || updatedItems.length > 0) {
    return { status: "error", message: t.errItemsChanged, removedSlugs, updatedItems };
  }

  const items = input.cart.map((line) => {
    const row = bySlug.get(line.slug)!;
    return { menuItemId: row.id, nameVi: row.nameVi, nameEn: row.nameEn, unitPrice: row.price, quantity: line.qty };
  });
  const subtotal = items.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);

  // Tổng tiền CHỐT: phải đúng bằng số khách đã thấy trên nút đặt. Khác (quán vừa bật phụ phí, đổi đơn giá/km…)
  // → không tạo đơn, trả tổng mới để khách xem lại. Sau khi tạo, phí không bao giờ bị sửa.
  const totals = orderTotals(subtotal, input.fulfillment, quote?.meters ?? null, pricing);
  if (totals.total !== input.expectedTotal) {
    return { status: "error", message: t.errTotalChanged, totals, pricing };
  }
  const surchargeLabel =
    totals.surcharge > 0 && pricing.surcharge
      ? lang === "en"
        ? pricing.surcharge.labelEn || pricing.surcharge.labelVi
        : pricing.surcharge.labelVi
      : null;

  for (let attempt = 0; attempt < 5; attempt++) {
    const code = newOrderCode();
    try {
      await db.order.create({
        data: {
          code,
          fulfillment: input.fulfillment,
          customerName: input.customerName,
          customerPhone: input.customerPhone,
          deliveryAddress: input.fulfillment === "DELIVERY" ? input.deliveryAddress : null,
          note: input.note,
          requestedTime,
          subtotal,
          deliveryLat: quote?.lat ?? null,
          deliveryLng: quote?.lng ?? null,
          distanceMeters: quote?.meters ?? null,
          deliveryFee: totals.deliveryFee,
          surcharge: totals.surcharge,
          surchargeLabel,
          total: totals.total,
          lang,
          consentAt: now,
          items: { create: items },
        },
      });
      return { status: "success", code };
    } catch (error) {
      if (!isUniqueViolation(error)) throw error;
    }
  }
  return { status: "error", message: t.errGeneric };
}
