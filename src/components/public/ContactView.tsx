import { directionsUrl, phoneDigits, zaloUrl } from "@/lib/branch-links";
import { connection } from "next/server";
import { DAY_NAMES, describeInterval, formatShopDate, todayStatus, WEEK_ORDER } from "@/lib/hours";
import { pick, ui, type Lang } from "@/lib/i18n";
import { getMainBranch } from "@/server/dal/branch";
import type { ReactNode } from "react";
import { ChatIcon, ClockIcon, PhoneIcon, PinIcon } from "./icons";

const tileBase =
  "flex min-h-16 flex-col items-center justify-center gap-1 rounded-sm px-2 py-2.5 text-center text-sm font-semibold transition-colors sm:min-h-12 sm:flex-row sm:gap-2 sm:text-base";

/**
 * Nội dung trang Liên hệ: nút Gọi/Zalo/Chỉ đường, trạng thái mở cửa (giờ VN), bảng giờ tuần
 * (tô đậm hôm nay), ngày nghỉ/đổi giờ sắp tới. Không nhúng bản đồ (nhẹ trang, không gửi dữ liệu cho bên thứ ba).
 * Đọc DB lúc request → trang bọc trong `<Suspense fallback={<ContactViewFallback />}>`.
 */
export async function ContactView({ lang }: { lang: Lang }) {
  await connection(); // giờ mở cửa / ngày hôm nay tính theo lúc khách xem, không theo lúc build
  const t = ui[lang];
  const branch = await getMainBranch();
  if (!branch) return null;

  const status = todayStatus(branch.openingHours, branch.specialHours);
  const upcoming = branch.specialHours.filter((s) => s.date >= status.date);
  const note = branch.hoursNoteVi ? pick(branch.hoursNoteVi, branch.hoursNoteEn, lang) : null;
  const specialNote = status.special
    ? pick(status.special.noteVi ?? "", status.special.noteEn, lang)
    : "";

  return (
    <div className="grid gap-8 md:grid-cols-2">
      <section aria-labelledby="contact-info" className="space-y-4 md:self-start">
        <h2 id="contact-info" className="sr-only">
          {t.contact}
        </h2>
        <address className="divide-y divide-line rounded-sm border border-line bg-paper-deep/40 not-italic">
          <InfoRow icon={<PinIcon />} label={t.address}>
            {branch.address}
          </InfoRow>
          <InfoRow icon={<PhoneIcon />} label={t.phone}>
            <a href={`tel:${phoneDigits(branch.phone)}`} className="font-medium text-ink tabular-nums hover:underline">
              {branch.phone}
            </a>
          </InfoRow>
          <InfoRow icon={<ClockIcon />} label={t.today}>
            <span className="tabular-nums">{describeInterval(status.today, lang)}</span>
            {specialNote && ` · ${specialNote}`}
          </InfoRow>
        </address>

        <div className="grid grid-cols-3 gap-2 sm:gap-3 md:grid-cols-1 lg:grid-cols-3">
          <a href={`tel:${phoneDigits(branch.phone)}`} className={`${tileBase} bg-brand text-paper hover:bg-brand-dark`}>
            <PhoneIcon />
            {t.callNow}
          </a>
          <a
            href={zaloUrl(branch.zaloPhone ?? branch.phone)}
            target="_blank"
            rel="noopener noreferrer"
            className={`${tileBase} bg-ink text-paper hover:bg-ink/85`}
          >
            <ChatIcon />
            {t.zaloChat}
          </a>
          <a
            href={directionsUrl(branch)}
            target="_blank"
            rel="noopener noreferrer"
            className={`${tileBase} border border-ink/25 text-ink hover:border-ink`}
          >
            <PinIcon />
            {t.directions}
          </a>
        </div>
      </section>

      <section aria-labelledby="opening-hours" className="space-y-4 rounded-sm border border-line p-4 sm:p-6">
        <div className="flex flex-wrap items-center gap-3">
          <h2 id="opening-hours" className="font-display text-2xl font-medium text-ink">
            {t.weeklyHours}
          </h2>
          <span
            data-open-status={status.isOpen ? "open" : "closed"}
            className={`rounded-sm px-2.5 py-1 text-xs font-semibold uppercase tracking-wider ${
              status.isOpen ? "bg-[#e3ecdf] text-[#2f5a2a]" : "bg-ink/10 text-ink-soft"
            }`}
          >
            {status.isOpen ? t.openNow : t.closedNow}
          </span>
        </div>

        <table className="w-full text-left text-ink-soft">
          <tbody className="divide-y divide-line">
            {WEEK_ORDER.map((d) => {
              const day = branch.openingHours.find((h) => h.dayOfWeek === d);
              const isToday = d === status.dayOfWeek;
              const interval =
                !day || day.isClosed ? null : { opens: day.opensMinute, closes: day.closesMinute };
              return (
                <tr
                  key={d}
                  aria-current={isToday ? "date" : undefined}
                  className={isToday ? "bg-paper-deep font-semibold text-ink" : undefined}
                >
                  <th scope="row" className="px-2 py-2 font-[inherit] sm:px-3">
                    {DAY_NAMES[lang][d]}
                    {isToday && <span className="ml-1.5 whitespace-nowrap text-xs font-semibold text-brass-ink">({t.today})</span>}
                  </th>
                  <td className="whitespace-nowrap px-2 py-2 text-right tabular-nums sm:px-3">{describeInterval(interval, lang)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {note && <p className="whitespace-pre-line text-sm text-ink-soft">{note}</p>}

        {upcoming.length > 0 && (
          <div>
            <h3 className="mb-2 font-semibold text-ink">{t.upcomingChanges}</h3>
            <ul className="space-y-1 text-ink-soft" data-upcoming="true">
              {upcoming.map((s) => {
                const hours =
                  s.isClosed || s.opensMinute === null || s.closesMinute === null
                    ? t.closedAllDay
                    : describeInterval({ opens: s.opensMinute, closes: s.closesMinute }, lang);
                const sNote = s.noteVi ? pick(s.noteVi, s.noteEn, lang) : "";
                return (
                  <li key={s.date}>
                    <span className="font-medium">{formatShopDate(s.date, lang)}</span>: {hours}
                    {sNote && ` · ${sNote}`}
                  </li>
                );
              })}
            </ul>
          </div>
        )}
      </section>
    </div>
  );
}

/** Một dòng thông tin có biểu tượng trong thẻ liên hệ. */
function InfoRow({ icon, label, children }: { icon: ReactNode; label: string; children: ReactNode }) {
  return (
    <div className="flex gap-3 p-4">
      <span aria-hidden="true" className="mt-0.5 shrink-0 text-brass-ink">
        {icon}
      </span>
      <p className="min-w-0 text-ink-soft">
        <span className="block text-xs font-semibold uppercase tracking-[0.14em] text-ink">{label}</span>
        {children}
      </p>
    </div>
  );
}

export function ContactViewFallback() {
  return <div aria-hidden="true" className="h-96 animate-pulse rounded-sm bg-paper-deep" />;
}
