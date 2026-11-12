import { ui, type Lang } from "@/lib/i18n";
import { directionsUrl, phoneDigits, zaloUrl } from "@/lib/branch-links";
import { getMainBranch } from "@/server/dal/branch";

const barClass =
  "fixed inset-x-0 bottom-0 z-40 grid grid-cols-3 border-t border-stone-200 bg-white pb-[env(safe-area-inset-bottom)] shadow-[0_-2px_8px_rgba(0,0,0,0.06)] md:hidden";
const itemClass =
  "flex min-h-14 flex-col items-center justify-center gap-0.5 text-xs font-semibold text-stone-800 active:bg-stone-100";

/** Thanh Gọi · Zalo · Chỉ đường cố định ở đáy màn hình (chỉ di động). */
export async function MobileActionBar({ lang }: { lang: Lang }) {
  const branch = await getMainBranch();
  if (!branch) return null;

  const t = ui[lang];

  return (
    <nav aria-label={t.siteName} className={barClass}>
      <a href={`tel:${phoneDigits(branch.phone)}`} className={itemClass}>
        <span aria-hidden="true" className="text-lg">📞</span>
        {t.call}
      </a>
      <a
        href={zaloUrl(branch.zaloPhone ?? branch.phone)}
        target="_blank"
        rel="noopener noreferrer"
        className={itemClass}
      >
        <span aria-hidden="true" className="text-lg">💬</span>
        {t.zalo}
      </a>
      <a href={directionsUrl(branch)} target="_blank" rel="noopener noreferrer" className={itemClass}>
        <span aria-hidden="true" className="text-lg">📍</span>
        {t.directions}
      </a>
    </nav>
  );
}

/** Khung giữ chỗ khi đang tải dữ liệu chi nhánh – giữ bố cục không nhảy. */
export function MobileActionBarFallback() {
  return <div aria-hidden="true" className={`${barClass} h-14`} />;
}
