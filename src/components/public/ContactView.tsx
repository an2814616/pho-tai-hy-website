import { directionsUrl, formatPhone, phoneDigits, zaloUrl } from "@/lib/branch-links";
import { connection } from "next/server";
import { DAY_NAMES, describeInterval, formatShopDate, todayStatus, uniformHours, WEEK_ORDER } from "@/lib/hours";
import { pick, ui, type Lang } from "@/lib/i18n";
import { getMainBranch, type PublicBranch } from "@/server/dal/branch";
import { Suspense, type ReactNode } from "react";
import { ArrowRightIcon, BowlMotif, ChatIcon, ClockIcon, PhoneIcon, PinIcon } from "./icons";
import { ShopClock } from "./ShopClock";

const tileBase =
  "flex min-h-16 flex-col items-center justify-center gap-1 rounded-lg px-2 py-2.5 text-center text-sm font-semibold shadow-card transition-[background-color,border-color,scale] duration-150 active:scale-[0.97] sm:min-h-14 sm:flex-row sm:gap-2 sm:text-base";
const card = "rounded-lg bg-card shadow-card ring-1 ring-paper/10";

/**
 * Nội dung trang Liên hệ (hướng "ấm, có chiều sâu"): 3 nút Gọi/Zalo/Chỉ đường lên đầu ·
 * thẻ trắng địa chỉ + SĐT + hôm nay (nhãn mở/đóng viên thuốc) · khung giấy "Ghé quán" có tô phở + nút mở bản đồ ·
 * thẻ giờ tuần (dòng hôm nay nền đỏ), ngày nghỉ/đổi giờ sắp tới.
 * Không nhúng bản đồ (nhẹ trang, không gửi dữ liệu cho bên thứ ba).
 * Dữ liệu có cache nên nằm sẵn trong HTML; chỉ phần theo giờ thật (hôm nay, đang mở, ngày sắp tới) nằm trong `<Suspense>`.
 */
export async function ContactView({ lang }: { lang: Lang }) {
  const t = ui[lang];
  const branch = await getMainBranch();
  if (!branch) return null;

  const note = branch.hoursNoteVi ? pick(branch.hoursNoteVi, branch.hoursNoteEn, lang) : null;
  const everyDay = uniformHours(branch.openingHours);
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
            className={`${tileBase} bg-paper/10 text-paper hover:bg-paper/20`}
          >
            <ChatIcon />
            {t.zaloChat}
          </a>
          <a
            href={mapsHref}
            target="_blank"
            rel="noopener noreferrer"
            className={`${tileBase} bg-card text-paper ring-1 ring-paper/15 hover:ring-paper/40`}
          >
            <PinIcon />
            {t.directions}
          </a>
        </div>

        <address className={`${card} divide-y divide-paper/10 not-italic`}>
          <InfoRow icon={<PinIcon />} label={t.address}>
            {branch.address}
          </InfoRow>
          <InfoRow icon={<PhoneIcon />} label={t.phone}>
            <a
              href={`tel:${phoneDigits(branch.phone)}`}
              className="-my-2 inline-flex min-h-11 items-center text-lg font-semibold text-paper tabular-nums hover:text-brass-light"
            >
              {formatPhone(branch.phone)}
            </a>
          </InfoRow>
          <InfoRow icon={<ClockIcon />} label={t.today}>
            <Suspense fallback={<span aria-hidden="true">&nbsp;</span>}>
              <TodayHours branch={branch} lang={lang} />
            </Suspense>
          </InfoRow>
        </address>

        {/* Khung giấy mời ghé quán – thay cho bản đồ nhúng. */}
        <div className="relative overflow-hidden rounded-lg bg-paper/10 p-5 ring-1 ring-paper/15 sm:p-6">
          <BowlMotif aria-hidden="true" className="pointer-events-none absolute -right-4 -bottom-6 w-36 text-brass-light/15 sm:w-44" />
          <p className="relative font-display text-2xl font-medium text-paper">{t.visitUs}</p>
          <p className="relative mt-1 max-w-[30ch] text-paper/75">{t.visitInvite}</p>
          <a
            href={mapsHref}
            target="_blank"
            rel="noopener noreferrer"
            className="relative mt-4 inline-flex min-h-12 items-center gap-2 rounded-sm bg-paper/10 px-5 font-medium text-paper shadow-card transition-[background-color,scale] duration-150 hover:bg-paper/20 active:scale-[0.97]"
          >
            <PinIcon />
            {t.openInMaps}
            <ArrowRightIcon />
          </a>
        </div>
      </section>

      <section aria-labelledby="opening-hours" className={`${card} p-4 sm:p-6 md:self-start`}>
        <div className="mb-3 flex flex-wrap items-center gap-3">
          <h2 id="opening-hours" className="font-display text-2xl font-medium text-paper">
            {t.weeklyHours}
          </h2>
          <Suspense fallback={null}>
            <LiveStatusPill branch={branch} lang={lang} />
          </Suspense>
        </div>

        {everyDay ? (
          // Cả tuần cùng giờ → một dòng gọn + dòng "sống" theo giờ hiện tại.
          <div className="rounded-md bg-paper/[0.06] px-4 py-3">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-brass-light">{t.openEveryDay}</p>
            <p className="mt-1 font-display text-3xl tabular-nums text-paper">{describeInterval(everyDay, lang)}</p>
            <ShopClock
              weekly={branch.openingHours}
              special={branch.specialHours}
              lang={lang}
              className="mt-2 text-sm text-paper/75"
            />
          </div>
        ) : (
          <table className="w-full border-separate border-spacing-y-1 text-left">
            <tbody>
              <Suspense fallback={<WeekRows branch={branch} lang={lang} today={null} />}>
                <LiveWeekRows branch={branch} lang={lang} />
              </Suspense>
            </tbody>
          </table>
        )}
        {note && <p className="mt-4 whitespace-pre-line text-sm text-paper/75">{note}</p>}

        <Suspense fallback={null}>
          <UpcomingChanges branch={branch} lang={lang} />
        </Suspense>
      </section>
    </div>
  );
}

type LiveProps = { branch: PublicBranch; lang: Lang };

/** Trạng thái theo lúc khách xem, không theo lúc build. */
async function liveStatus(branch: PublicBranch) {
  await connection();
  return todayStatus(branch.openingHours, branch.specialHours);
}

async function TodayHours({ branch, lang }: LiveProps) {
  const t = ui[lang];
  const status = await liveStatus(branch);
  const specialNote = status.special ? pick(status.special.noteVi ?? "", status.special.noteEn, lang) : "";
  return (
    <span className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
      <span className="tabular-nums text-paper">
        {describeInterval(status.today, lang)}
        {specialNote && <span className="text-paper/75"> · {specialNote}</span>}
      </span>
      <StatusPill open={status.isOpen} label={status.isOpen ? t.openNow : t.closedNow} />
    </span>
  );
}

async function LiveStatusPill({ branch, lang }: LiveProps) {
  const { isOpen } = await liveStatus(branch);
  return <StatusPill open={isOpen} label={isOpen ? ui[lang].openNow : ui[lang].closedNow} dataAttr />;
}

async function LiveWeekRows({ branch, lang }: LiveProps) {
  const { dayOfWeek } = await liveStatus(branch);
  return <WeekRows branch={branch} lang={lang} today={dayOfWeek} />;
}

/** Bảy dòng giờ tuần; `today` = null → chưa tô dòng hôm nay (bản nằm sẵn trong HTML). */
function WeekRows({ branch, lang, today }: LiveProps & { today: number | null }) {
  const t = ui[lang];
  return (
    <>
      {WEEK_ORDER.map((d) => {
        const day = branch.openingHours.find((h) => h.dayOfWeek === d);
        const isToday = d === today;
        const interval =
          !day || day.isClosed ? null : { opens: day.opensMinute, closes: day.closesMinute };
        return (
          <tr key={d} aria-current={isToday ? "date" : undefined} className={isToday ? "text-paper" : "text-paper/75"}>
            <th
              scope="row"
              className={`rounded-l-md px-3 py-2.5 ${isToday ? "bg-brand font-semibold" : "border-b border-paper/15 font-normal"}`}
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
                isToday ? "bg-brand font-semibold" : "border-b border-paper/15"
              }`}
            >
              {describeInterval(interval, lang)}
            </td>
          </tr>
        );
      })}
    </>
  );
}

async function UpcomingChanges({ branch, lang }: LiveProps) {
  const t = ui[lang];
  const { date } = await liveStatus(branch);
  const upcoming = branch.specialHours.filter((s) => s.date >= date);
  if (upcoming.length === 0) return null;
  return (
    <div className="mt-5 border-t border-paper/15 pt-4">
      <h3 className="mb-3 font-semibold text-paper">{t.upcomingChanges}</h3>
      <ul className="space-y-2.5 text-paper/75" data-upcoming="true">
        {upcoming.map((s) => {
          const hours =
            s.isClosed || s.opensMinute === null || s.closesMinute === null
              ? t.closedAllDay
              : describeInterval({ opens: s.opensMinute, closes: s.closesMinute }, lang);
          const sNote = s.noteVi ? pick(s.noteVi, s.noteEn, lang) : "";
          return (
            <li key={s.date} className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
              <span className="rounded-sm bg-paper/10 px-2 py-0.5 text-sm font-semibold text-paper">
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
  );
}

/** Nhãn "Đang mở / Đã đóng cửa" dạng viên thuốc có chấm màu. `dataAttr` → gắn `data-open-status` (chỉ một chỗ). */
function StatusPill({ open, label, dataAttr = false }: { open: boolean; label: string; dataAttr?: boolean }) {
  return (
    <span
      data-open-status={dataAttr ? (open ? "open" : "closed") : undefined}
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold uppercase tracking-wider ${
        open ? "bg-[#b9d8b0]/15 text-[#b9d8b0]" : "bg-paper/10 text-paper/75"
      }`}
    >
      <span aria-hidden="true" className={`size-1.5 rounded-full ${open ? "bg-[#9fd49a]" : "bg-paper/60"}`} />
      {label}
    </span>
  );
}

/** Một dòng thông tin có biểu tượng trong thẻ liên hệ. */
function InfoRow({ icon, label, children }: { icon: ReactNode; label: string; children: ReactNode }) {
  return (
    <div className="flex gap-3 p-4 sm:p-5">
      <span aria-hidden="true" className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-full bg-paper/10 text-brass-light">
        {icon}
      </span>
      <div className="min-w-0 text-paper/75">
        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-brass-light">{label}</p>
        <div className="mt-1">{children}</div>
      </div>
    </div>
  );
}

