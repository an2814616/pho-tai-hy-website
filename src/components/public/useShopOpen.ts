"use client";

import { useCallback, useSyncExternalStore } from "react";
import { isOpenAt, type DayHours, type SpecialDay } from "@/lib/hours";

export type ShopHours = { weekly: DayHours[]; special: SpecialDay[] };

/** Báo React tính lại mỗi phút → đúng giờ đóng / mở nút tự đổi, không cần tải lại trang. */
function subscribe(onChange: () => void): () => void {
  const timer = window.setInterval(onChange, 60_000);
  return () => window.clearInterval(timer);
}

/** Máy chủ + lần render đầu khi hydrate coi như đang mở → hiện "Gọi" như cũ, không lệch hydration. */
const assumeOpen = () => true;

/**
 * Quán có đang mở không, tính trên máy khách theo giờ Việt Nam (`isOpenAt`, cùng hàm trang chủ dùng).
 * Trang vẫn được lưu đệm như cũ vì máy chủ không cần biết giờ hiện tại.
 */
export function useShopOpen({ weekly, special }: ShopHours): boolean {
  const getSnapshot = useCallback(() => isOpenAt(weekly, special), [weekly, special]);
  return useSyncExternalStore(subscribe, getSnapshot, assumeOpen);
}
