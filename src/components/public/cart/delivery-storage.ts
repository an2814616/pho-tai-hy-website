/**
 * Điểm giao "lưu cho lần sau" (ADR 0003 D9): chỉ nằm trong localStorage của trình duyệt khách, không gửi về
 * máy chủ cho tới khi khách đặt đơn. Khách tự bỏ tick / xoá dữ liệu trình duyệt là mất.
 */
const KEY = "pth-delivery-v1";

export type SavedDelivery = { lat: number; lng: number; address: string };

export function readSavedDelivery(): SavedDelivery | null {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? "null") as SavedDelivery | null;
    if (raw && typeof raw.lat === "number" && typeof raw.lng === "number" && typeof raw.address === "string") return raw;
  } catch {
    // bộ nhớ bị chặn / dữ liệu hỏng → coi như chưa lưu
  }
  return null;
}

export function writeSavedDelivery(value: SavedDelivery | null): void {
  try {
    if (value) localStorage.setItem(KEY, JSON.stringify(value));
    else localStorage.removeItem(KEY);
  } catch {
    // bỏ qua
  }
}
