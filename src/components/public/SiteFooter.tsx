import Link from "next/link";
import { directionsUrl, phoneDigits } from "@/lib/branch-links";
import { describeInterval, todayStatus } from "@/lib/hours";
import { mainNavItems, pick, ui, type Lang } from "@/lib/i18n";
import { getMainBranch } from "@/server/dal/branch";

/**
 * Footer: thông tin chi nhánh (địa chỉ, SĐT, giờ mở cửa) + điều hướng.
 * Đọc DB lúc request → PublicShell bọc trong `<Suspense fallback={<SiteFooterFallback />}>`.
 * Link chính sách quyền riêng tư sẽ thêm khi trang đó được làm (bước 12 HANDOFF).
 */
export async function SiteFooter({ lang }: { lang: Lang }) {
  const t = ui[lang];
  const branch = await getMainBranch();
  const year = new Date().getFullYear();
  const status = branch && todayStatus(branch.openingHours, branch.specialHours);
  const note = branch?.hoursNoteVi ? pick(branch.hoursNoteVi, branch.hoursNoteEn, lang) : null;

  return (
    <footer className="border-t border-stone-200 bg-stone-50 text-sm text-stone-600">
      <div className="mx-auto grid max-w-5xl gap-8 px-4 py-10 md:grid-cols-3">
        <div>
          <p className="mb-1 text-base font-bold text-red-700">{t.siteName}</p>
          <p>{t.tagline}</p>
        </div>

        {branch && (
          <address className="not-italic">
            <dl className="space-y-2">
              <div>
                <dt className="font-semibold text-stone-800">{t.address}</dt>
                <dd>
                  <a
                    href={directionsUrl(branch)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hover:text-stone-900 hover:underline"
                  >
                    {branch.address}
                  </a>
                </dd>
              </div>
              <div>
                <dt className="font-semibold text-stone-800">{t.phone}</dt>
                <dd>
                  <a href={`tel:${phoneDigits(branch.phone)}`} className="hover:text-stone-900 hover:underline">
                    {branch.phone}
                  </a>
                </dd>
              </div>
              <div>
                <dt className="font-semibold text-stone-800">{t.openingHours}</dt>
                <dd>
                  {t.today}: {describeInterval(status?.today ?? null, lang)}{" "}
                  <span className={status?.isOpen ? "font-semibold text-green-700" : "font-semibold text-stone-500"}>
                    · {status?.isOpen ? t.openNow : t.closedNow}
                  </span>
                </dd>
                {note && <dd className="mt-1 whitespace-pre-line text-xs">{note}</dd>}
              </div>
            </dl>
          </address>
        )}

        <nav aria-label={t.mainNav}>
          <ul className="space-y-2">
            {mainNavItems(lang).map((item) => (
              <li key={item.href}>
                <Link href={item.href} className="hover:text-stone-900 hover:underline">
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>
      <p className="border-t border-stone-200 px-4 py-4 text-center text-xs text-stone-500">
        © {year} {t.siteName}. {t.allRightsReserved}
      </p>
    </footer>
  );
}

/** Khung giữ chỗ khi đang đọc thông tin chi nhánh. */
export function SiteFooterFallback() {
  return <footer aria-hidden="true" className="h-48 border-t border-stone-200 bg-stone-50" />;
}
