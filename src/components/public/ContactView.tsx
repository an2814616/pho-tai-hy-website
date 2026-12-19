import { directionsUrl, formatPhone, phoneDigits, zaloUrl } from "@/lib/branch-links";
import { connection } from "next/server";
import Link from "next/link";
import { DAY_NAMES, describeInterval, formatShopDate, todayStatus, uniformHours, WEEK_ORDER } from "@/lib/hours";
import { menuPath, pick, ui, type Lang } from "@/lib/i18n";
import { getMainBranch, type PublicBranch } from "@/server/dal/branch";
import { Suspense, type ReactNode } from "react";
import { FaqSection } from "./FaqSection";
import { GoogleReviews } from "./GoogleReviews";
import { ChatIcon, ClockIcon, MenuBookIcon, PhoneIcon, PinIcon } from "./icons";
import { ShopClock } from "./ShopClock";

const card = "rounded-xl bg-card shadow-card ring-1 ring-paper/10";
const actionBase =
  "inline-flex min-h-11 flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-sm px-4 text-sm font-semibold transition-[background-color,scale] duration-150 active:scale-[0.97]";

const NEEDS = {
  vi: {
    title: "Anh chị cần gì?",
    group: ["Giữ chỗ nhóm đông", "Báo số người và giờ đến, quán sắp bàn trước."],
    find: ["Tìm đường tới quán", "Mở Google Maps dẫn tới tận cửa. Có chỗ đậu ô tô."],
    menu: ["Hỏi món, hỏi giá", "Giá từng món có sẵn trên Thực đơn, cần tư vấn thêm cứ nhắn quán."],
    feedback: ["Góp ý về bữa ăn", "Món chưa vừa ý hay phục vụ chưa tốt, anh chị nói thẳng để quán sửa."],
    invoice: ["Hoá đơn, chuyển khoản", "Nhắn Zalo trước để quán hướng dẫn."],
    other: ["Hợp tác, việc khác", "Cung cấp nguyên liệu, truyền thông, tuyển dụng… gọi cho quán."],
    visit: "Trước khi tới quán",
  },
  en: {
    title: "How can we help?",
    group: ["Tables for a group", "Tell us how many and when, and we will have it ready."],
    find: ["Getting here", "Open Google Maps to our door. Car parking available."],
    menu: ["Dishes and prices", "Every price is on the menu. Message us if you want advice."],
    feedback: ["Feedback on your meal", "Something not right? Tell us and we will fix it."],
    invoice: ["Invoices and bank transfers", "Message us on Zalo first and we will guide you."],
    other: ["Partnerships and more", "Suppliers, media, jobs and everything else: give us a call."],
    visit: "Before you visit",
  },
} as const;

/**
 * Trang Liên hệ sắp theo **việc khách cần** (yêu cầu 20/12/2026): 6 thẻ việc, mỗi thẻ có nút dẫn thẳng tới cách giải quyết ·
 * trước khi tới quán (địa chỉ, SĐT, giờ mở cửa, ngày nghỉ) cạnh đánh giá Google · Hỏi đáp (gộp từ trang /hoi-dap cũ).
 * Dữ liệu có cache nên nằm sẵn trong HTML; chỉ phần theo giờ thật (hôm nay, đang mở, ngày sắp tới) nằm trong `<Suspense>`.
 */
export async function ContactView({ lang }: { lang: Lang }) {
  const t = ui[lang];
  const n = NEEDS[lang];
  const branch = await getMainBranch();
  if (!branch) return <FaqSection lang={lang} />;

  const note = branch.hoursNoteVi ? pick(branch.hoursNoteVi, branch.hoursNoteEn, lang) : null;
  const everyDay = uniformHours(branch.openingHours);
  const tel = `tel:${phoneDigits(branch.phone)}`;
  const zalo: Action = { href: zaloUrl(branch.zaloPhone ?? branch.phone), label: t.zaloChat, icon: <ChatIcon width={18} height={18} />, external: true };
  const call: Action = { href: tel, label: t.callNow, icon: <PhoneIcon width={18} height={18} /> };

  return (
    <div className="space-y-12 md:space-y-16">
      <section aria-labelledby="contact-needs">
        <h2 id="contact-needs" className="font-display text-3xl font-medium text-paper md:text-4xl">
          {n.title}
        </h2>
        <ul className="mt-5 grid gap-3 sm:grid-cols-2 md:mt-7 md:gap-4 lg:grid-cols-3">
          <Need text={n.group} icon={<ClockIcon />} actions={[zalo, call]} />
          <Need text={n.find} icon={<PinIcon />} actions={[{ href: directionsUrl(branch), label: t.directions, icon: <PinIcon width={18} height={18} />, external: true }]} />
          <Need text={n.menu} icon={<MenuBookIcon />} actions={[{ href: menuPath(lang), label: t.viewMenu, icon: <MenuBookIcon width={18} height={18} />, internal: true }, zalo]} />
          <Need text={n.feedback} icon={<ChatIcon />} actions={[zalo, call]} />
          <Need text={n.invoice} icon={<ChatIcon />} actions={[zalo]} />
          <Need text={n.other} icon={<PhoneIcon />} actions={[call]} />
        </ul>
      </section>

      <div className="grid items-start gap-6 lg:grid-cols-2 lg:gap-8">
        <section aria-labelledby="contact-visit" className={card}>
          <div className="flex flex-wrap items-center justify-between gap-3 px-4 pt-5 sm:px-6">
            <h2 id="contact-visit" className="font-display text-3xl font-medium text-paper">
              {n.visit}
            </h2>
            <Suspense fallback={null}>
              <LiveStatusPill branch={branch} lang={lang} />
            </Suspense>
          </div>
          <address className="mt-3 divide-y divide-paper/10 not-italic">
            <InfoRow icon={<PinIcon />} label={t.address}>
              {branch.address}
            </InfoRow>
            <InfoRow icon={<PhoneIcon />} label={t.phone}>
              <a href={tel} className="-my-2 inline-flex min-h-11 items-center text-lg font-semibold text-paper tabular-nums hover:text-brass-light">
                {formatPhone(branch.phone)}
              </a>
            </InfoRow>
          </address>
          <div className="border-t border-paper/10 p-4 sm:p-6">
            <h3 className="mb-3 font-display text-2xl font-medium text-paper">{t.openingHours}</h3>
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
          </div>
        </section>

        <GoogleReviews branch={branch} lang={lang} id="contact-reviews" />
      </div>

      <FaqSection lang={lang} />
    </div>
  );
}

type Action = { href: string; label: string; icon: ReactNode; external?: boolean; internal?: boolean };

/** Một việc khách hay cần: biểu tượng, mô tả ngắn và 1–2 nút; nút đầu (cách nên dùng) nền đỏ. */
function Need({ text: [title, hint], icon, actions }: { text: readonly [string, string]; icon: ReactNode; actions: Action[] }) {
  return (
    <li className={`${card} flex flex-col p-4 sm:p-5`}>
      <div className="flex gap-3">
        <span aria-hidden="true" className="flex size-10 shrink-0 items-center justify-center rounded-full bg-paper/10 text-brass-light">
          {icon}
        </span>
        <div className="min-w-0">
          <h3 className="font-display text-xl font-medium leading-snug text-paper">{title}</h3>
          <p className="mt-1 text-sm leading-relaxed text-paper/75">{hint}</p>
        </div>
      </div>
      <div className="mt-auto flex gap-2 pt-4">
        {actions.map((action, i) => {
          const className = `${actionBase} ${i === 0 ? "bg-brand text-paper hover:bg-brand-dark" : "text-paper ring-1 ring-paper/25 hover:bg-paper/10"}`;
          return action.internal ? (
            <Link key={action.href} href={action.href} className={className}>
              {action.icon}
              {action.label}
            </Link>
          ) : (
            <a key={action.href} href={action.href} {...(action.external && { target: "_blank", rel: "noopener noreferrer" })} className={className}>
              {action.icon}
              {action.label}
            </a>
          );
        })}
      </div>
    </li>
  );
}

type LiveProps = { branch: PublicBranch; lang: Lang };

/** Trạng thái theo lúc khách xem, không theo lúc build. */
async function liveStatus(branch: PublicBranch) {
  await connection();
  return todayStatus(branch.openingHours, branch.specialHours);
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

