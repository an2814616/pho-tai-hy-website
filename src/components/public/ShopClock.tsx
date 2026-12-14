"use client";

import { useCallback, useSyncExternalStore, Fragment } from "react";
import { DAY_NAMES, describeNextChange, formatClock, nextChange, shopNow } from "@/lib/hours";
import type { Lang } from "@/lib/i18n";
import type { ShopHours } from "./useShopOpen";

/** Báo React tính lại mỗi 30 giây → giờ trên dòng chữ không lệch quá nửa phút, không cần tải lại trang. */
function subscribe(onChange: () => void): () => void {
  const timer = window.setInterval(onChange, 30_000);
  return () => window.clearInterval(timer);
}

/** Máy chủ không biết giờ của khách → chưa hiện gì (giữ chỗ bằng min-h), máy khách điền ngay khi hydrate. */
const onServer = () => "";

/**
 * Dòng "sống" theo giờ Việt Nam: "Thứ năm · 2:30 chiều · Đang mở · đến 10:00 tối" (en tương ứng), tự cập nhật.
 * Chuỗi là giá trị nguyên thuỷ → useSyncExternalStore so sánh được, chỉ vẽ lại khi chữ đổi.
 */
export function ShopClock({ weekly, special, lang, className }: ShopHours & { lang: Lang; className?: string }) {
  const getSnapshot = useCallback(() => {
    const now = shopNow();
    const status = describeNextChange(nextChange(weekly, special), lang);
    return [DAY_NAMES[lang][now.dayOfWeek], formatClock(now.minute, lang), ...status.split(" · ")].join("|");
  }, [weekly, special, lang]);
  const text = useSyncExternalStore(subscribe, getSnapshot, onServer);
  // Mỗi cụm ("Thứ năm", "2:30 chiều", "mở lúc 6:00 sáng"…) không bị cắt giữa chừng; chỉ xuống dòng giữa các cụm.
  return (
    <p className={`min-h-6 ${className ?? ""}`} aria-live="off">
      {text.split("|").map((part, i, all) => (
        <Fragment key={i}>
          {i > 0 && " "}
          <span className="whitespace-nowrap">
            {part}
            {i < all.length - 1 && " ·"}
          </span>
        </Fragment>
      ))}
    </p>
  );
}
