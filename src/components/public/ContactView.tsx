import { directionsUrl, phoneDigits, zaloUrl } from "@/lib/branch-links";
import { connection } from "next/server";
import { DAY_NAMES, describeInterval, formatShopDate, todayStatus, WEEK_ORDER } from "@/lib/hours";
import { pick, ui, type Lang } from "@/lib/i18n";
import { getMainBranch } from "@/server/dal/branch";
import type { ReactNode } from "react";
import { ArrowRightIcon, BowlMotif, ChatIcon, ClockIcon, PhoneIcon, PinIcon } from "./icons";

const tileBase =
  "flex min-h-16 flex-col items-center justify-center gap-1 rounded-lg px-2 py-2.5 text-center text-sm font-semibold shadow-card transition-[background-color,border-color,scale] duration-150 active:scale-[0.97] sm:min-h-14 sm:flex-row sm:gap-2 sm:text-base";
const card = "rounded-lg bg-white shadow-card ring-1 ring-ink/5";

/**
 * Nội dung trang Liên hệ (hướng "ấm, có chiều sâu"): 3 nút Gọi/Zalo/Chỉ đường lên đầu ·
 * thẻ trắng địa chỉ + SĐT + hôm nay (nhãn mở/đóng viên thuốc) · khung giấy "Ghé quán" có tô phở + nút mở bản đồ ·
 * thẻ giờ tuần (dòng hôm nay nền đỏ), ngày nghỉ/đổi giờ sắp tới.
 * Không nhúng bản đồ (nhẹ trang, không gửi dữ liệu cho bên thứ ba).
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
  const mapsHref = directionsUrl(branch);

  return (
    <div className="grid gap-6 md:grid-cols-2 md:gap-8">
      <section aria-labelledby="contact-info" className="space-y-5 md:self-start">
        <h2 id="contact-info" className="sr-only">
          {t.contact}
        </h2>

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
            href={mapsHref}
            target="_blank"
            rel="noopener noreferrer"
            className={`${tileBase} bg-white text-ink ring-1 ring-ink/15 hover:ring-ink/40`}
          >
            <PinIcon />
            {t.directions}
          </a>
        </div>

        <address className={`${card} divide-y divide-line not-italic`}>
          <InfoRow icon={<PinIcon />} label={t.address}>
            {branch.address}
          </InfoRow>
          <InfoRow icon={<PhoneIcon />} label={t.phone}>
            <a
              href={`tel:${phoneDigits(branch.phone)}`}
              className="-my-2 inline-flex min-h-11 items-center text-lg font-semibold text-ink tabular-nums hover:text-brand"
            >
              {branch.phone}
            </a>
          </InfoRow>
          <InfoRow icon={<ClockIcon />} label={t.today}>
            <span className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
              <span className="tabular-nums text-ink">
                {describeInterval(status.today, lang)}
                {specialNote && <span className="text-ink-soft"> · {specialNote}</span>}
              </span>
              <StatusPill open={status.isOpen} label={status.isOpen ? t.openNow : t.closedNow} />
            </span>
          </InfoRow>
        </address>

        {/* Khung giấy mời ghé quán – thay cho bản đồ nhúng. */}
        <div className="paper-grain relative overflow-hidden rounded-lg bg-paper-deep p-5 ring-1 ring-line sm:p-6">
          <BowlMotif aria-hidden="true" className="pointer-events-none absolute -right-4 -bottom-6 w-36 text-brand/15 sm:w-44" />
          <p className="relative font-display text-2xl font-medium text-ink">{t.visitUs}</p>
          <p className="relative mt-1 max-w-[30ch] text-ink-soft">{t.visitInvite}</p>
          <a
            href={mapsHref}
            target="_blank"
            rel="noopener noreferrer"
            className="relative mt-4 inline-flex min-h-12 items-center gap-2 rounded-sm bg-ink px-5 font-medium text-paper shadow-card transition-[background-color,scale] duration-150 hover:bg-ink/85 active:scale-[0.97]"
          >
            <PinIcon />
            {t.openInMaps}
            <ArrowRightIcon />
          </a>
        </div>
      </section>

      <section aria-labelledby="opening-hours" className={`${card} p-4 sm:p-6 md:self-start`}>
        <div className="mb-3 flex flex-wrap items-center gap-3">
          <h2 id="opening-hours" className="font-display text-2xl font-medium text-ink">
            {t.weeklyHours}
          </h2>
          <StatusPill open={status.isOpen} label={status.isOpen ? t.openNow : t.closedNow} dataAttr />
        </div>

        <table className="w-full border-separate border-spacing-y-1 text-left">
          <tbody>
            {WEEK_ORDER.map((d) => {
              const day = branch.openingHours.find((h) => h.dayOfWeek === d);
              const isToday = d === status.dayOfWeek;
              const interval =
                !day || day.isClosed ? null : { opens: day.opensMinute, closes: day.closesMinute };
              return (
                <tr key={d} aria-current={isToday ? "date" : undefined} className={isToday ? "text-paper" : "text-ink-soft"}>
                  <th
                    scope="row"
                    className={`rounded-l-md px-3 py-2.5 ${isToday ? "bg-brand font-semibold" : "border-b border-line font-normal"}`}
                  >
                    {DAY_NAMES[lang][d]}
                    {isToday && (
                      <span className="ml-2 whitespace-nowrap text-xs font-semibold uppercase tracking-wider text-brass-light">
                        {t.today}
                      </span>
                    )}
                  </th>
                  <td
                    className={`whitespace-nowrap rounded-r-md px-3 py-2.5 text-right tabular-nums ${
                      isToday ? "bg-brand font-semibold" : "border-b border-line"
                    }`}
                  >
                    {describeInterval(interval, lang)}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {note && <p className="mt-4 whitespace-pre-line text-sm text-ink-soft">{note}</p>}

        {upcoming.length > 0 && (
          <div className="mt-5 border-t border-line pt-4">
            <h3 className="mb-3 font-semibold text-ink">{t.upcomingChanges}</h3>
            <ul className="space-y-2.5 text-ink-soft" data-upcoming="true">
              {upcoming.map((s) => {
                const hours =
                  s.isClosed || s.opensMinute === null || s.closesMinute === null
                    ? t.closedAllDay
                    : describeInterval({ opens: s.opensMinute, closes: s.closesMinute }, lang);
                const sNote = s.noteVi ? pick(s.noteVi, s.noteEn, lang) : "";
                return (
                  <li key={s.date} className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
                    <span className="rounded-sm bg-paper-deep px-2 py-0.5 text-sm font-semibold text-ink">
                      {formatShopDate(s.date, lang)}
                    </span>
                    <span>
                      {hours}
                      {sNote && ` · ${sNote}`}
                    </span>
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

/** Nhãn "Đang mở / Đã đóng cửa" dạng viên thuốc có chấm màu. `dataAttr` → gắn `data-open-status` (chỉ một chỗ). */
function StatusPill({ open, label, dataAttr = false }: { open: boolean; label: string; dataAttr?: boolean }) {
  return (
    <span
      data-open-status={dataAttr ? (open ? "open" : "closed") : undefined}
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold uppercase tracking-wider ${
        open ? "bg-[#e3ecdf] text-[#2f5a2a]" : "bg-ink/[0.07] text-ink-soft"
      }`}
    >
      <span aria-hidden="true" className={`size-1.5 rounded-full ${open ? "bg-[#3f7a38]" : "bg-ink-soft/60"}`} />
      {label}
    </span>
  );
}

/** Một dòng thông tin có biểu tượng trong thẻ liên hệ. */
function InfoRow({ icon, label, children }: { icon: ReactNode; label: string; children: ReactNode }) {
  return (
    <div className="flex gap-3 p-4 sm:p-5">
      <span aria-hidden="true" className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-full bg-paper-deep text-brass-ink">
        {icon}
      </span>
      <div className="min-w-0 text-ink-soft">
        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-brass-ink">{label}</p>
        <div className="mt-1">{children}</div>
      </div>
    </div>
  );
}

export function ContactViewFallback() {
  return <div aria-hidden="true" className="h-96 animate-pulse rounded-lg bg-paper-deep" />;
}
