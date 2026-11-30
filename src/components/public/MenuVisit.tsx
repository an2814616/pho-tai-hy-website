import Link from "next/link";
import type { ReactNode } from "react";
import { directionsUrl, phoneDigits, zaloUrl } from "@/lib/branch-links";
import { DAY_NAMES, describeInterval, WEEK_ORDER } from "@/lib/hours";
import { contactPath, pick, ui, type Lang } from "@/lib/i18n";
import { getMainBranch } from "@/server/dal/branch";
import { ChatIcon, PhoneIcon, PinIcon } from "./icons";

const secondary =
  "inline-flex min-h-12 items-center justify-center gap-2 rounded-sm border border-ink/30 px-4 font-semibold text-ink transition-colors hover:border-ink";

/**
 * Khép lại trang Thực đơn: địa chỉ, giờ mở cửa, Gọi / Zalo / Chỉ đường là chữ thật trong HTML. Chỉ dùng giờ tuần đã lưu
 * (không tính "đang mở") → nằm sẵn trong khung tĩnh; ngày nghỉ đặc biệt xem ở trang Liên hệ.
 */
export async function MenuVisit({ lang }: { lang: Lang }) {
  const t = ui[lang];
  const branch = await getMainBranch();
  if (!branch) return null;

  const week = WEEK_ORDER.map((dow) => {
    const day = branch.openingHours.find((d) => d.dayOfWeek === dow);
    const open = day && !day.isClosed ? { opens: day.opensMinute, closes: day.closesMinute } : null;
    return { name: DAY_NAMES[lang][dow], hours: describeInterval(open, lang) };
  });
  const sameAllWeek = week.every((day) => day.hours === week[0].hours);
  const rows = sameAllWeek ? [{ name: t.everyDay, hours: week[0].hours }] : week;

  return (
    <section
      aria-labelledby="menu-visit-title"
      className="paper-sheet paper-grain mt-6 rounded-lg bg-paper px-4 py-8 text-ink md:mt-10 md:grid md:grid-cols-2 md:gap-14 md:px-8 md:py-12"
    >
      <div>
        <h2 id="menu-visit-title" className="font-display text-[2.4rem] font-medium leading-tight tracking-tight md:text-6xl">
          {t.visitUs}
        </h2>
        <p className="mt-3 text-lg leading-relaxed text-ink-soft">{t.visitInvite}</p>
        <div className="mt-6 grid grid-cols-2 gap-3">
          <a
            href={directionsUrl(branch)}
            target="_blank"
            rel="noopener noreferrer"
            className="col-span-2 inline-flex min-h-12 items-center justify-center gap-2 rounded-sm bg-brand px-4 font-semibold text-paper transition-colors hover:bg-brand-dark"
          >
            <PinIcon width={20} height={20} />
            {t.directions}
          </a>
          <a href={`tel:${phoneDigits(branch.phone)}`} className={secondary}>
            <PhoneIcon width={20} height={20} />
            {t.call}
          </a>
          <a href={zaloUrl(branch.zaloPhone ?? branch.phone)} target="_blank" rel="noopener noreferrer" className={secondary}>
            <ChatIcon width={20} height={20} />
            {t.zaloChat}
          </a>
        </div>
      </div>
      <dl className="mt-8 divide-y divide-ink/12 border-y border-ink/12 md:mt-0 md:self-center">
        <Fact label={t.address}>{branch.address}</Fact>
        <Fact label={t.phone}>
          <span className="tabular-nums">{branch.phone}</span>
        </Fact>
        <Fact label={t.openingHours}>
          <ul>
            {rows.map((row) => (
              <li key={row.name} className="flex justify-between gap-6">
                <span>{row.name}</span>
                <span className="tabular-nums">{row.hours}</span>
              </li>
            ))}
          </ul>
          {branch.hoursNoteVi && <p className="mt-1 whitespace-pre-line text-ink-soft">{pick(branch.hoursNoteVi, branch.hoursNoteEn, lang)}</p>}
          <Link
            href={contactPath(lang)}
            className="inline-flex min-h-11 items-center text-brand underline underline-offset-4 hover:text-brand-dark"
          >
            {t.upcomingChanges}
          </Link>
        </Fact>
      </dl>
    </section>
  );
}

function Fact({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="py-4">
      <dt className="text-sm font-semibold text-brass-ink">{label}</dt>
      <dd className="mt-0.5 text-lg leading-relaxed">{children}</dd>
    </div>
  );
}
