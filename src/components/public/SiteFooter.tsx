import Link from "next/link";
import { connection } from "next/server";
import { directionsUrl, phoneDigits } from "@/lib/branch-links";
import { describeInterval, todayStatus } from "@/lib/hours";
import { faqPath, mainNavItems, pick, privacyPath, ui, type Lang } from "@/lib/i18n";
import { getMainBranch } from "@/server/dal/branch";
import { getSiteSetting } from "@/server/dal/site";

const linkClass = "inline-flex min-h-11 items-center text-paper/80 underline-offset-4 md:min-h-0 transition-colors hover:text-paper hover:underline";

/**
 * Footer nền mực: thương hiệu + mạng xã hội · địa chỉ / SĐT / giờ hôm nay · điều hướng.
 * Đọc DB lúc request → PublicShell bọc trong `<Suspense fallback={<SiteFooterFallback />}>`.
 */
export async function SiteFooter({ lang }: { lang: Lang }) {
  await connection(); // giờ mở cửa / ngày hôm nay tính theo lúc khách xem, không theo lúc build
  const t = ui[lang];
  const [branch, site] = await Promise.all([getMainBranch(), getSiteSetting()]);
  const year = new Date().getFullYear();
  const status = branch && todayStatus(branch.openingHours, branch.specialHours);
  const note = branch?.hoursNoteVi ? pick(branch.hoursNoteVi, branch.hoursNoteEn, lang) : null;
  const socials = [
    { label: "Facebook", href: site?.facebookUrl },
    { label: "Instagram", href: site?.instagramUrl },
    { label: "TikTok", href: site?.tiktokUrl },
  ].filter((s): s is { label: string; href: string } => Boolean(s.href));

  return (
    <footer className="border-t border-paper/10 bg-ink text-sm text-paper/80">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 md:grid-cols-12 md:gap-10 md:px-6 md:py-14">
        <div className="md:col-span-5">
          <p className="font-display text-3xl font-medium text-paper">{t.siteName}</p>
          <p className="mt-2 max-w-xs leading-relaxed">
            {t.tagline}
            {site?.establishedYear ? ` · ${t.since} ${site.establishedYear}` : ""}
          </p>
          {socials.length > 0 && (
            <div className="mt-6">
              <p className="mb-1 text-xs font-semibold uppercase tracking-[0.18em] text-brass-light md:mb-2">{t.followUs}</p>
              <ul className="flex flex-wrap gap-x-5 md:gap-y-2">
                {socials.map((s) => (
                  <li key={s.label}>
                    <a href={s.href} target="_blank" rel="noopener noreferrer" className={linkClass}>
                      {s.label}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        {branch && (
          <address className="not-italic md:col-span-4">
            <dl className="space-y-1 md:space-y-4">
              <div>
                <dt className="mb-1 text-xs font-semibold uppercase tracking-[0.18em] text-brass-light">{t.address}</dt>
                <dd>
                  <a href={directionsUrl(branch)} target="_blank" rel="noopener noreferrer" className={linkClass}>
                    {branch.address}
                  </a>
                </dd>
              </div>
              <div>
                <dt className="mb-1 text-xs font-semibold uppercase tracking-[0.18em] text-brass-light">{t.phone}</dt>
                <dd>
                  <a href={`tel:${phoneDigits(branch.phone)}`} className={linkClass}>
                    {branch.phone}
                  </a>
                </dd>
              </div>
              {/* Di động: bỏ dòng giờ cho gọn (trang chủ có dòng trạng thái ở hero, trang Liên hệ có bảng giờ). */}
              <div className="hidden md:block">
                <dt className="mb-1 text-xs font-semibold uppercase tracking-[0.18em] text-brass-light">{t.openingHours}</dt>
                <dd>
                  {t.today}: {describeInterval(status?.today ?? null, lang)}{" "}
                  <span className={status?.isOpen ? "text-[#b9d8b0]" : "text-paper/60"}>
                    · {status?.isOpen ? t.openNow : t.closedNow}
                  </span>
                </dd>
                {note && <dd className="mt-1 whitespace-pre-line text-xs text-paper/60">{note}</dd>}
              </div>
            </dl>
          </address>
        )}

        <nav aria-label={t.mainNav} className="md:col-span-3">
          <ul className="grid grid-cols-2 gap-x-6 md:block md:space-y-2.5">
            {[...mainNavItems(lang), { href: faqPath(lang), label: t.faq }].map((item) => (
              <li key={item.href}>
                <Link href={item.href} className={`${linkClass} w-full md:w-auto`}>
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>
      <div className="border-t border-paper/10">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-6 gap-y-2 px-4 py-5 text-xs text-paper/50 md:px-6">
          <p>
            © {year} {t.siteName}. {t.allRightsReserved}
          </p>
          <Link href={privacyPath(lang)} className="inline-flex min-h-11 items-center underline-offset-4 hover:text-paper hover:underline md:min-h-0">
            {t.privacy}
          </Link>
        </div>
      </div>
    </footer>
  );
}

/** Khung giữ chỗ khi đang đọc thông tin chi nhánh. */
export function SiteFooterFallback() {
  return <footer aria-hidden="true" className="h-72 bg-ink" />;
}
