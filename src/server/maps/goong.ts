import { z } from "zod";
import type { PlaceSuggestion } from "@/lib/delivery-quote";

/**
 * Gọi Goong Maps (https://rsapi.goong.io – định dạng giống Google Maps) TỪ MÁY CHỦ, khoá `GOONG_API_KEY`
 * không bao giờ gửi xuống trình duyệt. Bản đồ hiển thị dùng khoá riêng `NEXT_PUBLIC_GOONG_MAPTILES_KEY`.
 * Lỗi mạng / khoá sai / dữ liệu lạ → ném GoongError (không lộ chi tiết cho khách).
 */
const BASE = "https://rsapi.goong.io";
const TIMEOUT_MS = 8000;

export class GoongError extends Error {}

export type LatLng = { lat: number; lng: number };

export function isGoongConfigured(): boolean {
  return Boolean(process.env.GOONG_API_KEY);
}

async function call(path: string, params: Record<string, string>): Promise<unknown> {
  const key = process.env.GOONG_API_KEY;
  if (!key) throw new GoongError("GOONG_API_KEY is not set");
  const url = new URL(path, BASE);
  for (const [k, v] of Object.entries(params)) url.searchParams.set(k, v);
  url.searchParams.set("api_key", key);
  let res: Response;
  try {
    res = await fetch(url, { signal: AbortSignal.timeout(TIMEOUT_MS), cache: "no-store" });
  } catch (error) {
    throw new GoongError(`Goong ${path} network error: ${error instanceof Error ? error.message : error}`);
  }
  if (!res.ok) throw new GoongError(`Goong ${path} HTTP ${res.status}`);
  return res.json();
}

const point = (p: LatLng) => `${p.lat},${p.lng}`;

const matrixSchema = z.object({
  rows: z
    .array(
      z.object({
        elements: z
          .array(z.object({ status: z.string().optional(), distance: z.object({ value: z.number() }).optional() }))
          .min(1),
      }),
    )
    .min(1),
});

/** Quãng đường đi xe máy (mét) giữa 2 điểm. null = không có đường. */
export async function routeDistanceMeters(from: LatLng, to: LatLng): Promise<number | null> {
  const data = await call("/DistanceMatrix", {
    origins: point(from),
    destinations: point(to),
    vehicle: "bike",
  });
  const parsed = matrixSchema.safeParse(data);
  if (!parsed.success) throw new GoongError("Goong DistanceMatrix: unexpected response");
  const element = parsed.data.rows[0].elements[0];
  if (element.status && element.status !== "OK") return null;
  return element.distance ? Math.round(element.distance.value) : null;
}

const autocompleteSchema = z.object({
  predictions: z
    .array(
      z.object({
        place_id: z.string(),
        description: z.string(),
        structured_formatting: z
          .object({ main_text: z.string().optional(), secondary_text: z.string().optional() })
          .optional(),
      }),
    )
    .optional()
    .default([]),
});

/** Gợi ý địa chỉ khi khách gõ, ưu tiên quanh quán. */
export async function searchPlaces(input: string, near: LatLng, sessionToken: string): Promise<PlaceSuggestion[]> {
  const data = await call("/Place/AutoComplete", {
    input,
    location: point(near),
    radius: "20",
    limit: "6",
    sessiontoken: sessionToken,
  });
  const parsed = autocompleteSchema.safeParse(data);
  if (!parsed.success) throw new GoongError("Goong AutoComplete: unexpected response");
  return parsed.data.predictions.slice(0, 6).map((p) => ({
    placeId: p.place_id,
    main: p.structured_formatting?.main_text || p.description,
    secondary: p.structured_formatting?.secondary_text || "",
  }));
}

const locationSchema = z.object({ lat: z.number(), lng: z.number() });
const detailSchema = z.object({
  result: z.object({ formatted_address: z.string().optional(), geometry: z.object({ location: locationSchema }) }),
});

/** Toạ độ + địa chỉ đầy đủ của một gợi ý. */
export async function placeDetail(placeId: string, sessionToken: string): Promise<LatLng & { address: string }> {
  const data = await call("/Place/Detail", { place_id: placeId, sessiontoken: sessionToken });
  const parsed = detailSchema.safeParse(data);
  if (!parsed.success) throw new GoongError("Goong Place/Detail: unexpected response");
  const { geometry, formatted_address } = parsed.data.result;
  return { ...geometry.location, address: formatted_address ?? "" };
}

const geocodeSchema = z.object({
  results: z.array(z.object({ formatted_address: z.string() })).optional().default([]),
});

/** Địa chỉ gần đúng của một điểm (để gợi ý sẵn ô địa chỉ). "" nếu không có. */
export async function reverseGeocode(at: LatLng): Promise<string> {
  const data = await call("/Geocode", { latlng: point(at) });
  const parsed = geocodeSchema.safeParse(data);
  if (!parsed.success) throw new GoongError("Goong Geocode: unexpected response");
  return parsed.data.results[0]?.formatted_address ?? "";
}
