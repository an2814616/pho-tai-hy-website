import { directionsUrl, phoneDigits, zaloUrl } from "@/lib/branch-links";
import { DAY_NAMES, describeInterval, formatShopDate, todayStatus, WEEK_ORDER } from "@/lib/hours";
import { pick, ui, type Lang } from "@/lib/i18n";
import { getMainBranch } from "@/server/dal/branch";

const buttonBase =
  "flex min-h-12 items-center justify-center gap-2 rounded-lg px-5 py-3 font-semibold transition-colors";

/**
 * Nội dung trang Liên hệ: nút Gọi/Zalo/Chỉ đường, trạng thái mở cửa (giờ VN), bảng giờ tuần
 * (tô đậm hôm nay), ngày nghỉ/đổi giờ sắp tới. Không nhúng bản đồ (nhẹ trang, không gửi dữ liệu cho bên thứ ba).
 * Đọc DB lúc request → trang bọc trong `<Suspense fallback={<ContactViewFallback />}>`.
 */
export async function ContactView({ lang }: { lang: Lang }) {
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
      <section aria-labelledby="contact-info" className="space-y-5">
        <h2 id="contact-info" className="sr-only">
          {t.contact}
        </h2>
        <address className="space-y-3 not-italic text-stone-700">
          <p>
            <span className="block text-sm font-semibold text-stone-900">{t.address}</span>
            {branch.address}
          </p>
          <p>
            <span className="block text-sm font-semibold text-stone-900">{t.phone}</span>
            <a href={`tel:${phoneDigits(branch.phone)}`} className="hover:underline">
              {branch.phone}
            </a>
          </p>
        </address>

        <div className="grid gap-3 sm:grid-cols-3 md:grid-cols-1 lg:grid-cols-3">
          <a href={`tel:${phoneDigits(branch.phone)}`} className={`${buttonBase} bg-red-700 text-white hover:bg-red-800`}>
            <span aria-hidden="true">📞</span>
            {t.callNow}
          </a>
          <a
            href={zaloUrl(branch.zaloPhone ?? branch.phone)}
            target="_blank"
            rel="noopener noreferrer"
            className={`${buttonBase} bg-blue-600 text-white hover:bg-blue-700`}
          >
            <span aria-hidden="true">💬</span>
            {t.zaloChat}
          </a>
          <a
            href={directionsUrl(branch)}
            target="_blank"
            rel="noopener noreferrer"
            className={`${buttonBase} bg-stone-100 text-stone-900 hover:bg-stone-200`}
          >
            <span aria-hidden="true">📍</span>
            {t.directions}
          </a>
        </div>
      </section>

      <section aria-labelledby="opening-hours" className="space-y-4">
        <div className="flex flex-wrap items-center gap-3">
          <h2 id="opening-hours" className="text-xl font-bold text-stone-900">
            {t.weeklyHours}
          </h2>
          <span
            data-open-status={status.isOpen ? "open" : "closed"}
            className={`rounded-full px-3 py-1 text-sm font-semibold ${
              status.isOpen ? "bg-green-100 text-green-800" : "bg-stone-200 text-stone-700"
            }`}
          >
            {status.isOpen ? t.openNow : t.closedNow}
          </span>
        </div>

        <p className="text-stone-700">
          {t.today}: <strong>{describeInterval(status.today, lang)}</strong>
          {specialNote && ` · ${specialNote}`}
        </p>

        <table className="w-full text-left text-stone-700">
          <tbody className="divide-y divide-stone-100">
            {WEEK_ORDER.map((d) => {
              const day = branch.openingHours.find((h) => h.dayOfWeek === d);
              const isToday = d === status.dayOfWeek;
              const interval =
                !day || day.isClosed ? null : { opens: day.opensMinute, closes: day.closesMinute };
              return (
                <tr
                  key={d}
                  aria-current={isToday ? "date" : undefined}
                  className={isToday ? "bg-amber-50 font-bold text-stone-900" : undefined}
                >
                  <th scope="row" className="px-3 py-2 font-[inherit]">
                    {DAY_NAMES[lang][d]}
                    {isToday && <span className="ml-2 text-xs font-semibold text-amber-700">({t.today})</span>}
                  </th>
                  <td className="px-3 py-2 text-right tabular-nums">{describeInterval(interval, lang)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {note && <p className="whitespace-pre-line text-sm text-stone-600">{note}</p>}

        {upcoming.length > 0 && (
          <div>
            <h3 className="mb-2 font-semibold text-stone-900">{t.upcomingChanges}</h3>
            <ul className="space-y-1 text-stone-700" data-upcoming="true">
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

export function ContactViewFallback() {
  return <div aria-hidden="true" className="h-96 animate-pulse rounded-xl bg-stone-100" />;
}
