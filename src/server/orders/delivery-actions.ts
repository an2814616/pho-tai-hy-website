"use server";

import { z } from "zod";
import {
  straightLineMeters,
  VN_BOUNDS,
  type PlaceResult,
  type QuoteResult,
  type SearchResult,
} from "@/lib/delivery-quote";
import type { Lang } from "@/lib/i18n";
import { orderUi } from "@/lib/order-i18n";
import { db } from "@/server/db";
import { MapsError, placeDetail, reverseGeocode, routeDistanceMeters, searchPlaces } from "@/server/maps/google";
import { hitMapLimit } from "@/server/maps/limit";
import { clientIp } from "@/server/request-ip";
import { deliveryReady, readShopOrigin, type ShopOrigin } from "./pricing";
import { originKey, roundCoord, signQuote } from "./quote";

/**
 * Action bản đồ cho trang đặt món (công khai). Chỉ chạy khi quán đang nhận đơn giao (tránh tốn phí Google Maps),
 * có giới hạn theo IP. Lỗi Google Maps → thông báo chung, chi tiết chỉ ghi log máy chủ.
 */

const langSchema = z.enum(["vi", "en"]).catch("vi");
const coordSchema = z.object({
  lat: z.number().min(VN_BOUNDS.minLat).max(VN_BOUNDS.maxLat),
  lng: z.number().min(VN_BOUNDS.minLng).max(VN_BOUNDS.maxLng),
});
const sessionSchema = z.uuid();

type Gate = { ok: true; origin: ShopOrigin; maxMeters: number } | { ok: false; message: string };

async function gate(lang: Lang): Promise<Gate> {
  const t = orderUi[lang];
  const settings = await db.siteSetting.findUnique({
    where: { id: "site" },
    select: { orderingEnabled: true, deliveryEnabled: true, deliveryMaxMeters: true },
  });
  const origin = await readShopOrigin();
  if (!settings?.orderingEnabled || !deliveryReady(settings.deliveryEnabled, origin)) {
    return { ok: false, message: t.errDeliveryOff };
  }
  if (hitMapLimit(await clientIp())) return { ok: false, message: t.errMapBusy };
  return { ok: true, origin: origin!, maxMeters: settings.deliveryMaxMeters };
}

function failed(lang: Lang, error: unknown): { status: "error"; message: string } {
  if (!(error instanceof MapsError)) throw error;
  console.error("google-maps", error.message);
  return { status: "error", message: orderUi[lang].errMapFailed };
}

/** Báo giá quãng đường từ quán tới điểm khách ghim. `withAddress` = gợi ý địa chỉ cho điểm đó. */
export async function quoteDelivery(raw: { lat: number; lng: number; lang: string; withAddress?: boolean }): Promise<QuoteResult> {
  const lang = langSchema.parse(raw.lang);
  const t = orderUi[lang];
  const point = coordSchema.safeParse(raw);
  if (!point.success) return { status: "error", message: t.errLocation };
  const g = await gate(lang);
  if (!g.ok) return { status: "error", message: g.message };

  const to = { lat: roundCoord(point.data.lat), lng: roundCoord(point.data.lng) };
  // Đường đi luôn ≥ đường chim bay → chắc chắn ngoài vùng thì khỏi gọi Google Maps.
  const crow = straightLineMeters(g.origin, to);
  if (crow > g.maxMeters) return { status: "out", meters: Math.round(crow) };

  try {
    const [meters, address] = await Promise.all([
      routeDistanceMeters(g.origin, to),
      raw.withAddress ? reverseGeocode(to).catch(() => "") : Promise.resolve(""),
    ]);
    if (meters === null) return { status: "error", message: t.errNoRoute };
    if (meters > g.maxMeters) return { status: "out", meters };
    const quote = signQuote({ lat: to.lat, lng: to.lng, origin: originKey(g.origin), meters });
    return { status: "ok", meters, quote, address };
  } catch (error) {
    return failed(lang, error);
  }
}

/** Gợi ý địa chỉ khi khách gõ (≥ 3 ký tự). */
export async function searchDeliveryAddress(raw: { input: string; session: string; lang: string }): Promise<SearchResult> {
  const lang = langSchema.parse(raw.lang);
  const input = String(raw.input ?? "").trim().slice(0, 120);
  if (input.length < 3 || !sessionSchema.safeParse(raw.session).success) return { status: "ok", suggestions: [] };
  const g = await gate(lang);
  if (!g.ok) return { status: "error", message: g.message };
  try {
    return { status: "ok", suggestions: await searchPlaces(input, g.origin, raw.session) };
  } catch (error) {
    return failed(lang, error);
  }
}

/** Toạ độ + địa chỉ của gợi ý khách chọn. */
export async function resolveDeliveryPlace(raw: { placeId: string; session: string; lang: string }): Promise<PlaceResult> {
  const lang = langSchema.parse(raw.lang);
  const t = orderUi[lang];
  const placeId = String(raw.placeId ?? "");
  if (!placeId || placeId.length > 300 || !sessionSchema.safeParse(raw.session).success) {
    return { status: "error", message: t.errLocation };
  }
  const g = await gate(lang);
  if (!g.ok) return { status: "error", message: g.message };
  try {
    const place = await placeDetail(placeId, raw.session);
    if (!coordSchema.safeParse(place).success) return { status: "error", message: t.errNoRoute };
    return { status: "ok", lat: place.lat, lng: place.lng, address: place.address };
  } catch (error) {
    return failed(lang, error);
  }
}
