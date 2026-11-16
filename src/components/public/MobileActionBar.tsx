import { ui, type Lang } from "@/lib/i18n";
import { directionsUrl, phoneDigits, zaloUrl } from "@/lib/branch-links";
import { getMainBranch } from "@/server/dal/branch";
import { getOrderingSettings } from "@/server/dal/site";
import { MobileCartBar, MobileCartTab } from "./cart/CartLinks";
import { ChatIcon, PhoneIcon, PinIcon } from "./icons";

const barClass =
  "fixed inset-x-0 bottom-0 z-40 grid border-t border-line bg-paper pb-[env(safe-area-inset-bottom)] shadow-[0_-2px_8px_rgba(0,0,0,0.06)] md:hidden";
const itemClass =
  "flex min-h-14 flex-col items-center justify-center gap-0.5 text-xs font-medium text-ink active:bg-paper-deep";

/** Thanh Gọi · Zalo · Chỉ đường (· Giỏ hàng khi đang nhận đơn) cố định ở đáy màn hình (chỉ di động). */
export async function MobileActionBar({ lang }: { lang: Lang }) {
  const [branch, ordering] = await Promise.all([getMainBranch(), getOrderingSettings()]);
  if (!branch) return null;

  const t = ui[lang];

  return (
    <>
      {ordering.orderingEnabled && <MobileCartBar lang={lang} />}
      <nav aria-label={t.siteName} className={`${barClass} ${ordering.orderingEnabled ? "grid-cols-4" : "grid-cols-3"}`}>
        <a href={`tel:${phoneDigits(branch.phone)}`} className={itemClass}>
          <PhoneIcon className="text-brand" />
          {t.call}
        </a>
        <a
          href={zaloUrl(branch.zaloPhone ?? branch.phone)}
          target="_blank"
          rel="noopener noreferrer"
          className={itemClass}
        >
          <ChatIcon className="text-brand" />
          {t.zalo}
        </a>
        <a href={directionsUrl(branch)} target="_blank" rel="noopener noreferrer" className={itemClass}>
          <PinIcon className="text-brand" />
          {t.directions}
        </a>
        {ordering.orderingEnabled && <MobileCartTab lang={lang} className={itemClass} />}
      </nav>
    </>
  );
}

/** Khung giữ chỗ khi đang tải dữ liệu chi nhánh – giữ bố cục không nhảy. */
export function MobileActionBarFallback() {
  return <div aria-hidden="true" className={`${barClass} h-14`} />;
}
