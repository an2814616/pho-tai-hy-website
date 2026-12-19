"use client";

import { useShopOpen, type ShopHours } from "./useShopOpen";

/** "● Đang mở cửa" / "● Đã đóng cửa" theo giờ Việt Nam, tính trên máy khách (trang vẫn lưu đệm được). */
export function OpenStatusLine({ hours, labels }: { hours: ShopHours; labels: { open: string; closed: string } }) {
  const open = useShopOpen(hours);
  return (
    <p className="flex items-center gap-2 text-sm font-semibold text-paper">
      <span aria-hidden="true" className={`size-2 shrink-0 rounded-full ${open ? "bg-[#9fd49a]" : "bg-paper/45"}`} />
      {open ? labels.open : labels.closed}
    </p>
  );
}
