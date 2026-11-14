/** Kiểu kết quả các action bản đồ của trang đặt món (ADR 0003) – dùng chung server/client. */

export type PlaceSuggestion = { placeId: string; main: string; secondary: string };

export type QuoteResult =
  /** `quote` = báo giá đã ký, gửi kèm form đặt món; `address` = địa chỉ gợi ý (có thể rỗng) */
  | { status: "ok"; meters: number; quote: string; address: string }
  | { status: "out"; meters: number }
  | { status: "error"; message: string };

export type SearchResult = { status: "ok"; suggestions: PlaceSuggestion[] } | { status: "error"; message: string };

export type PlaceResult = { status: "ok"; lat: number; lng: number; address: string } | { status: "error"; message: string };

/** Khung toạ độ Việt Nam – chặn toạ độ rác trước khi gọi dịch vụ bản đồ. */
export const VN_BOUNDS = { minLat: 8, maxLat: 24, minLng: 102, maxLng: 110 } as const;

/** Khoảng cách đường chim bay (mét) – chỉ để loại sớm điểm chắc chắn ngoài vùng giao, KHÔNG dùng tính phí. */
export function straightLineMeters(a: { lat: number; lng: number }, b: { lat: number; lng: number }): number {
  const R = 6_371_000;
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}
