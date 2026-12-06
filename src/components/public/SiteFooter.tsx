import Link from "next/link";
import { connection } from "next/server";
import { directionsUrl, formatPhone, phoneDigits } from "@/lib/branch-links";
import { describeInterval, todayStatus } from "@/lib/hours";
import { faqPath, mainNavItems, pick, privacyPath, ui, type Lang } from "@/lib/i18n";
import { getMainBranch } from "@/server/dal/branch";
import { getSiteSetting } from "@/server/dal/site";
import { FacebookIcon, PhoneIcon, TikTokIcon } from "./icons";

/** Nút đặc (nền sáng / đỏ + biểu tượng) – khách nhận ra là bấm được, không lẫn với chữ thường (yêu cầu chủ quán 05/12/2026). */
const buttonClass =
  "inline-flex min-h-11 items-center gap-2 rounded-full px-4 font-semibold shadow-card transition-colors";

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
    { label: "Facebook", href: site?.facebookUrl, Icon: FacebookIcon },
    { label: "Instagram", href: site?.instagramUrl, Icon: null },
    { label: "TikTok", href: site?.tiktokUrl, Icon: TikTokIcon },
  ].filter((s): s is { label: string; href: string; Icon: typeof FacebookIcon | null } => Boolean(s.href));

  return (
    <footer className="border-t border-paper/10 bg-ink text-sm text-paper/80">
      <div className="mx-auto grid max-w-6xl gap-7 px-4 py-9 md:grid-cols-12 md:gap-10 md:px-6 md:py-14">
        <div className="md:col-span-5">
          {/* Biển hiệu đỏ như logo đầu trang. */}
          <p className="inline-block rounded-sm bg-brand px-3 py-1 font-display text-2xl font-medium text-paper shadow-card md:text-3xl">
            {t.siteName}
          </p>
          <p className="mt-3 max-w-xs leading-relaxed">
            {t.tagline}
            {site?.establishedYear ? ` · ${t.since} ${site.establishedYear}` : ""}
          </p>
          {socials.length > 0 && (
            <div className="mt-5 md:mt-6">
              <p className="mb-2 text-xs font-semibold uppercase tracking-[0.18em] text-brass-light">{t.followUs}</p>
              <ul className="flex flex-wrap gap-2">
                {socials.map(({ label, href, Icon }) => (
                  <li key={label}>
                    <a
                      href={href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={`${buttonClass} bg-paper text-ink hover:bg-paper-deep active:bg-paper-deep`}
                    >
                      {Icon && <Icon width={18} height={18} />}
                      {label}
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
                <dd className="pt-1">
                  <a
                    href={`tel:${phoneDigits(branch.phone)}`}
                    className={`${buttonClass} bg-brand text-paper hover:bg-brand-dark active:bg-brand-dark`}
                  >
                    <PhoneIcon width={18} height={18} />
                    {formatPhone(branch.phone)}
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
          <ul className="grid grid-cols-3 gap-x-4 border-t border-paper/10 pt-3 md:block md:space-y-2.5 md:border-0 md:pt-0">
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
