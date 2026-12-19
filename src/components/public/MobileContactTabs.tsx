"use client";

import { ChatIcon, PhoneIcon } from "./icons";
import { useShopOpen, type ShopHours } from "./useShopOpen";

type Props = {
  hours: ShopHours;
  telHref: string;
  zaloHref: string;
  labels: { call: string; zalo: string; preOrder: string };
  className: string;
};

/**
 * Hai ô Gọi + Zalo của thanh đáy, đổi theo giờ:
 * - đang mở: Gọi · Zalo (như cũ);
 * - đã đóng: **Đặt trước** (Zalo – quán đọc tin khi mở cửa) · Gọi (chữ nhạt, vẫn bấm được).
 */
export function MobileContactTabs({ hours, telHref, zaloHref, labels, className }: Props) {
  const open = useShopOpen(hours);

  const call = (
    <a key="call" href={telHref} className={`${className} ${open ? "" : "text-paper/75"}`}>
      <PhoneIcon className={open ? "text-brass-light" : "text-paper/75"} />
      {labels.call}
    </a>
  );
  const zalo = (
    <a key="zalo" href={zaloHref} target="_blank" rel="noopener noreferrer" className={className}>
      <ChatIcon className="text-brass-light" />
      {open ? labels.zalo : labels.preOrder}
    </a>
  );

  return open ? [call, zalo] : [zalo, call];
}
