import { z } from "zod";
import type { PlaceSuggestion } from "@/lib/delivery-quote";

/**
 * Gọi Google Maps Platform TỪ MÁY CHỦ (ADR 0005). Khoá `GOOGLE_MAPS_API_KEY` không bao giờ gửi xuống trình duyệt
 * (giới hạn khoá theo IP máy chủ + chỉ bật Routes, Places (New), Geocoding). Bản đồ hiển thị dùng khoá riêng
 * `NEXT_PUBLIC_GOOGLE_MAPS_BROWSER_KEY`. Lỗi mạng / khoá sai / dữ liệu lạ → ném MapsError (không lộ chi tiết cho khách).
 * Chỉ xin đúng trường cần (`X-Goog-FieldMask`) để ở bậc giá Essentials.
 */
const TIMEOUT_MS = 8000;

export class MapsError extends Error {}

export type LatLng = { lat: number; lng: number };

export function isMapsConfigured(): boolean {
  return Boolean(process.env.GOOGLE_MAPS_API_KEY);
}

function apiKey(): string {
  const key = process.env.GOOGLE_MAPS_API_KEY;
  if (!key) throw new MapsError("GOOGLE_MAPS_API_KEY is not set");
  return key;
}

async function call(label: string, url: URL, init: RequestInit = {}): Promise<unknown> {
  let res: Response;
  try {
    res = await fetch(url, { ...init, signal: AbortSignal.timeout(TIMEOUT_MS), cache: "no-store" });
  } catch (error) {
    throw new MapsError(`Google ${label} network error: ${error instanceof Error ? error.message : error}`);
  }
  if (!res.ok) throw new MapsError(`Google ${label} HTTP ${res.status}`);
  return res.json();
}

/** Gọi API dạng mới (Routes, Places New): khoá + field mask trong header. */
function postJson(label: string, url: string, fieldMask: string, body: unknown): Promise<unknown> {
  return call(label, new URL(url), {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-Goog-Api-Key": apiKey(), "X-Goog-FieldMask": fieldMask },
    body: JSON.stringify(body),
  });
}

const latLng = (p: LatLng) => ({ latitude: p.lat, longitude: p.lng });

const routesSchema = z.object({
  routes: z.array(z.object({ distanceMeters: z.number().optional() })).optional().default([]),
});

/** Quãng đường đi xe máy (mét, `TWO_WHEELER` – có hỗ trợ ở Việt Nam) giữa 2 điểm. null = không có đường. */
export async function routeDistanceMeters(from: LatLng, to: LatLng): Promise<number | null> {
  const data = await postJson("computeRoutes", "https://routes.googleapis.com/directions/v2:computeRoutes", "routes.distanceMeters", {
    origin: { location: { latLng: latLng(from) } },
    destination: { location: { latLng: latLng(to) } },
    travelMode: "TWO_WHEELER",
  });
  const parsed = routesSchema.safeParse(data);
  if (!parsed.success) throw new MapsError("Google computeRoutes: unexpected response");
  const meters = parsed.data.routes[0]?.distanceMeters;
  return meters === undefined ? null : Math.round(meters);
}

const textSchema = z.object({ text: z.string() }).optional();
const autocompleteSchema = z.object({
  suggestions: z
    .array(
      z.object({
        placePrediction: z
          .object({
            placeId: z.string(),
            text: textSchema,
            structuredFormat: z.object({ mainText: textSchema, secondaryText: textSchema }).optional(),
          })
          .optional(),
      }),
    )
    .optional()
    .default([]),
});

/** Gợi ý địa chỉ khi khách gõ, ưu tiên trong 20 km quanh quán, chỉ Việt Nam. */
export async function searchPlaces(input: string, near: LatLng, sessionToken: string): Promise<PlaceSuggestion[]> {
  const data = await postJson(
    "places:autocomplete",
    "https://places.googleapis.com/v1/places:autocomplete",
    "suggestions.placePrediction.placeId,suggestions.placePrediction.text.text,suggestions.placePrediction.structuredFormat",
    {
      input,
      sessionToken,
      languageCode: "vi",
      includedRegionCodes: ["vn"],
      locationBias: { circle: { center: latLng(near), radius: 20_000 } },
    },
  );
  const parsed = autocompleteSchema.safeParse(data);
  if (!parsed.success) throw new MapsError("Google places:autocomplete: unexpected response");
  return parsed.data.suggestions
    .flatMap((s) => (s.placePrediction ? [s.placePrediction] : []))
    .slice(0, 6)
    .map((p) => ({
      placeId: p.placeId,
      main: p.structuredFormat?.mainText?.text || p.text?.text || "",
      secondary: p.structuredFormat?.secondaryText?.text || "",
    }));
}

const PLACE_ID_PATTERN = /^[A-Za-z0-9_-]{1,300}$/;
const detailSchema = z.object({
  formattedAddress: z.string().optional(),
  location: z.object({ latitude: z.number(), longitude: z.number() }),
});

/** Toạ độ + địa chỉ đầy đủ của một gợi ý (cùng `sessionToken` với lần gợi ý → tính 1 phiên). */
export async function placeDetail(placeId: string, sessionToken: string): Promise<LatLng & { address: string }> {
  if (!PLACE_ID_PATTERN.test(placeId)) throw new MapsError("Google place details: invalid place id");
  const url = new URL(`https://places.googleapis.com/v1/places/${placeId}`);
  url.searchParams.set("sessionToken", sessionToken);
  url.searchParams.set("languageCode", "vi");
  const data = await call("place details", url, {
    headers: { "X-Goog-Api-Key": apiKey(), "X-Goog-FieldMask": "location,formattedAddress" },
  });
  const parsed = detailSchema.safeParse(data);
  if (!parsed.success) throw new MapsError("Google place details: unexpected response");
  const { location, formattedAddress } = parsed.data;
  return { lat: location.latitude, lng: location.longitude, address: formattedAddress ?? "" };
}

const geocodeSchema = z.object({
  status: z.string(),
  results: z.array(z.object({ formatted_address: z.string() })).optional().default([]),
});

/** Địa chỉ gần đúng của một điểm (để gợi ý sẵn ô địa chỉ). "" nếu không có. */
export async function reverseGeocode(at: LatLng): Promise<string> {
  const url = new URL("https://maps.googleapis.com/maps/api/geocode/json");
  url.searchParams.set("latlng", `${at.lat},${at.lng}`);
  url.searchParams.set("language", "vi");
  url.searchParams.set("key", apiKey());
  const parsed = geocodeSchema.safeParse(await call("geocode", url));
  if (!parsed.success) throw new MapsError("Google geocode: unexpected response");
  if (parsed.data.status === "ZERO_RESULTS") return "";
  if (parsed.data.status !== "OK") throw new MapsError(`Google geocode status ${parsed.data.status}`);
  return parsed.data.results[0]?.formatted_address ?? "";
}
