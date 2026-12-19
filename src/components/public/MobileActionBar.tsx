import { ui, type Lang } from "@/lib/i18n";
import { directionsUrl, phoneDigits, zaloUrl } from "@/lib/branch-links";
import { getMainBranch } from "@/server/dal/branch";
import { getOrderingSettings } from "@/server/dal/site";
import { MobileCartBar, MobileCartTab } from "./cart/CartLinks";
import { PinIcon } from "./icons";
import { MobileContactTabs } from "./MobileContactTabs";
import { MobileMenuTab } from "./MobileMenuTab";

const barClass =
  "fixed inset-x-0 bottom-0 z-40 grid border-t border-paper/15 bg-ink pb-[env(safe-area-inset-bottom)] shadow-[0_-2px_8px_rgba(0,0,0,0.35)] md:hidden";
const itemClass =
  "flex min-h-14 min-w-0 flex-col items-center justify-center gap-0.5 whitespace-nowrap text-xs font-medium text-paper active:bg-paper/15";

/**
 * Thanh cố định ở đáy màn hình (chỉ di động): Thực đơn · Chỉ đường · Gọi · Zalo (· Giỏ hàng khi đang nhận đơn).
 * Thực đơn đầu tiên – khách vào từ Google Maps / link chia sẻ muốn xem giá trước; Giỏ ngoài cùng bên phải
 * (gần ngón cái, giống ứng dụng giao đồ ăn). 5 ô ở 360px = 72px mỗi ô.
 * Ngoài giờ mở cửa, ô Zalo lên trước thành "Đặt trước" (xem MobileContactTabs).
 */
export async function MobileActionBar({ lang }: { lang: Lang }) {
  const [branch, ordering] = await Promise.all([getMainBranch(), getOrderingSettings()]);
  if (!branch) return null;

  const t = ui[lang];

  return (
    <>
      {ordering.orderingEnabled && <MobileCartBar lang={lang} />}
      <nav data-mobile-bar aria-label={t.siteName} className={`${barClass} ${ordering.orderingEnabled ? "grid-cols-5" : "grid-cols-4"}`}>
        <MobileMenuTab lang={lang} className={itemClass} />
        <a href={directionsUrl(branch)} target="_blank" rel="noopener noreferrer" className={itemClass}>
          <PinIcon className="text-brass-light" />
          {t.directions}
        </a>
        <MobileContactTabs
          hours={{ weekly: branch.openingHours, special: branch.specialHours }}
          telHref={`tel:${phoneDigits(branch.phone)}`}
          zaloHref={zaloUrl(branch.zaloPhone ?? branch.phone)}
          labels={{ call: t.call, zalo: t.zalo, preOrder: t.preOrder }}
          className={itemClass}
        />
        {ordering.orderingEnabled && <MobileCartTab lang={lang} className={itemClass} />}
      </nav>
    </>
  );
}

/** Khung giữ chỗ khi đang tải dữ liệu chi nhánh – giữ bố cục không nhảy. */
export function MobileActionBarFallback() {
  return <div aria-hidden="true" className={`${barClass} h-14`} />;
}
