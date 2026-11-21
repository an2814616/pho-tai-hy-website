import Link from "next/link";
import { connection } from "next/server";
import type { ReactNode } from "react";
import { directionsUrl, phoneDigits, zaloUrl } from "@/lib/branch-links";
import { DAY_NAMES, describeInterval, formatShopDate, shopNow, WEEK_ORDER } from "@/lib/hours";
import { cartPath, contactPath, faqPath, formatPrice, menuPath, langAlternates, pick, ui, type Lang } from "@/lib/i18n";
import { formatKm } from "@/lib/order-pricing";
import { getMainBranch, type PublicBranch } from "@/server/dal/branch";
import { getOrderingSettings, type OrderingSettings } from "@/server/dal/site";
import { BowlMotif, ChatIcon, PhoneIcon } from "./icons";

type Faq = { q: string; a: ReactNode };

const linkClass = "font-medium text-brand underline underline-offset-4 hover:text-brand-dark";

/**
 * Chỉ gồm câu trả lời lấy từ dữ liệu thật (giờ, địa chỉ, SĐT trong CMS) hoặc từ cách website hoạt động.
 * Câu đặt món / mang về / giao hàng đọc công tắc trong CMS (ADR 0002). Câu còn chờ chủ quán xác nhận
 * (đỗ xe, món chay, dị ứng…) chưa đưa lên – xem docs/HANDOFF.md.
 */
function faqs(lang: Lang, branch: PublicBranch | null, ordering: OrderingSettings): Faq[] {
  const t = ui[lang];
  const vi = lang === "vi";
  const { date: today, dayOfWeek: todayDow } = shopNow();
  const upcoming = branch?.specialHours.filter((s) => s.date >= today).slice(0, 3) ?? [];

  const hours = branch && (
    <>
      {/* Giờ tuần (giờ thường, chưa tính ngày đặc biệt); dòng hôm nay nền đỏ như trang chủ / Liên hệ. */}
      <ul className="mt-1 max-w-sm space-y-1">
        {WEEK_ORDER.map((dow) => {
          const day = branch.openingHours.find((d) => d.dayOfWeek === dow);
          const interval = day && !day.isClosed ? { opens: day.opensMinute, closes: day.closesMinute } : null;
          const isToday = dow === todayDow;
          return (
            <li
              key={dow}
              aria-current={isToday ? "date" : undefined}
              className={`flex justify-between gap-6 rounded-md px-3 py-1.5 ${isToday ? "bg-brand font-semibold text-paper" : ""}`}
            >
              <span>
                {DAY_NAMES[lang][dow]}
                {isToday && <span className="ml-2 text-xs uppercase tracking-wider text-brass-light">{t.today}</span>}
              </span>
              <span className={`tabular-nums ${isToday ? "" : "text-ink"}`}>{describeInterval(interval, lang)}</span>
            </li>
          );
        })}
      </ul>
      {branch.hoursNoteVi && (
        <p className="mt-2 whitespace-pre-line">{pick(branch.hoursNoteVi, branch.hoursNoteEn, lang)}</p>
      )}
    </>
  );

  const contactLine = branch && (
    <>
      <a href={`tel:${phoneDigits(branch.phone)}`} className={linkClass}>
        {branch.phone}
      </a>{" "}
      {vi ? "hoặc" : "or"}{" "}
      <a href={zaloUrl(branch.zaloPhone ?? branch.phone)} target="_blank" rel="noopener noreferrer" className={linkClass}>
        {vi ? "nhắn Zalo" : "message us on Zalo"}
      </a>
    </>
  );

  const list: (Faq | false | null)[] = [
    branch && {
      q: vi ? "Quán mở cửa lúc mấy giờ?" : "What are your opening hours?",
      a: hours,
    },
    branch && {
      q: vi ? "Ngày lễ, Tết quán có mở cửa không?" : "Are you open on public holidays and Tết?",
      a: (
        <>
          <p>
            {vi
              ? "Ngày nghỉ và ngày đổi giờ được quán cập nhật trên trang "
              : "Closures and changed hours are posted on our "}
            <Link href={contactPath(lang)} className={linkClass}>
              {t.contact}
            </Link>
            {vi ? "." : " page."}
          </p>
          {upcoming.length > 0 && (
            <ul className="mt-2 space-y-1">
              {upcoming.map((s) => (
                <li key={s.date}>
                  {formatShopDate(s.date, lang)}:{" "}
                  <span className="text-ink">
                    {s.isClosed || s.opensMinute === null || s.closesMinute === null
                      ? t.closedAllDay
                      : describeInterval({ opens: s.opensMinute, closes: s.closesMinute }, lang)}
                  </span>
                  {s.noteVi && ` · ${pick(s.noteVi, s.noteEn, lang)}`}
                </li>
              ))}
            </ul>
          )}
        </>
      ),
    },
    branch && {
      q: vi ? "Quán ở đâu, đi đường nào?" : "Where are you and how do I get there?",
      a: (
        <p>
          {branch.address}.{" "}
          <a href={directionsUrl(branch)} target="_blank" rel="noopener noreferrer" className={linkClass}>
            {vi ? "Mở chỉ đường trên Google Maps" : "Get directions on Google Maps"}
          </a>
          .
        </p>
      ),
    },
    {
      q: vi ? "Có đặt bàn trước qua website được không?" : "Can I book a table on the website?",
      a: (
        <p>
          {vi
            ? "Hiện website chưa nhận đặt bàn trực tuyến. Muốn hỏi chỗ cho nhóm đông, anh chị gọi "
            : "We don't take online bookings yet. For a large group, please call "}
          {contactLine ?? (vi ? "cho quán" : "us")}.
        </p>
      ),
    },
    {
      // Trả lời theo công tắc thật trong CMS (ADR 0002) – đúng cả khi bật lẫn tắt nhận đơn.
      q: vi ? "Có đặt món mang về hoặc giao tận nơi qua website không?" : "Can I order takeaway or delivery online?",
      a: ordering.orderingEnabled ? (
        <>
          <p>
            {vi ? "Có. Bấm “Thêm” cạnh món trên trang " : "Yes. Tap “Add” next to a dish on our "}
            <Link href={menuPath(lang)} className={linkClass}>
              {t.menu}
            </Link>
            {vi ? ", rồi vào " : " page, then open your "}
            <Link href={cartPath(lang)} className={linkClass}>
              {t.cart}
            </Link>
            {vi
              ? " điền họ tên, số điện thoại rồi bấm đặt món. Tổng tiền hiện ngay trên nút đặt và là số tiền cuối cùng; quán gọi lại xác nhận, anh chị thanh toán khi nhận món (tiền mặt hoặc chuyển khoản)."
              : ", fill in your name and phone number and place the order. The total on the order button is the final amount; we will call to confirm and you pay when you receive it (cash or bank transfer)."}
          </p>
          <p>
            {ordering.deliveryEnabled
              ? vi
                ? `Quán nhận cả mang về và giao tận nơi. Khi chọn giao, anh chị ghim điểm nhận trên bản đồ; phí giao ${formatPrice(ordering.pricing.feePerKm, lang)}/km theo quãng đường xe máy (giao trong ${formatKm(ordering.pricing.maxMeters, lang)}) và hiện cùng tổng tiền trước khi đặt – quán không thu thêm sau đó.`
                : `We offer pick-up and delivery. For delivery, pin your location on the map; the fee is ${formatPrice(ordering.pricing.feePerKm, lang)}/km by motorbike route (up to ${formatKm(ordering.pricing.maxMeters, lang)}) and is shown with the total before you order – nothing is added afterwards.`
              : vi
                ? "Hiện quán chỉ nhận đơn mang về (đến quán lấy)."
                : "We currently offer pick-up only."}
          </p>
          {ordering.deliveryEnabled && ordering.deliveryNoteVi && (
            <p className="whitespace-pre-line">{pick(ordering.deliveryNoteVi, ordering.deliveryNoteEn, lang)}</p>
          )}
          <p>{vi ? "Website chỉ nhận đơn trong giờ mở cửa." : "Online orders are accepted during opening hours only."}</p>
        </>
      ) : (
        <p>
          {vi
            ? "Hiện quán chưa nhận đặt món qua website. Muốn đặt mang về, anh chị gọi "
            : "We are not taking online orders right now. For takeaway, please call "}
          {contactLine ?? (vi ? "cho quán" : "us")}.
        </p>
      ),
    },
    {
      q: vi ? "Giá các món là bao nhiêu?" : "How much are the dishes?",
      a: (
        <p>
          {vi ? "Giá từng món (VNĐ) có trên trang " : "Prices for every dish (in VND) are on our "}
          <Link href={menuPath(lang)} className={linkClass}>
            {t.menu}
          </Link>
          {vi
            ? ". Quán tự cập nhật nên giá trên website là giá đang bán."
            : " page. The restaurant updates it directly, so website prices are current."}
        </p>
      ),
    },
    {
      q: vi ? "Làm sao biết món nào đang hết?" : "How do I know if a dish is sold out?",
      a: (
        <p>
          {vi
            ? `Món tạm hết được ghi “${ui.vi.soldOut}” ngay trên thực đơn và được bật lại khi có hàng.`
            : `Dishes that are temporarily unavailable are marked “${ui.en.soldOut}” on the menu.`}
        </p>
      ),
    },
    {
      q: vi ? "Có thực đơn tiếng Anh không?" : "Is there a Vietnamese version of this website?",
      a: vi ? (
        <p>
          Có. Bấm <strong>EN</strong> ở đầu trang để xem website và thực đơn bằng tiếng Anh – tiện gửi cho bạn bè nước
          ngoài.
        </p>
      ) : (
        <p>
          Yes. Tap <strong>VI</strong> at the top of the page to switch to Vietnamese. Dish names are kept in Vietnamese
          with English descriptions where available.
        </p>
      ),
    },
  ];
  return list.filter((f): f is Faq => Boolean(f));
}

/** Trang Hỏi đáp: danh sách câu hỏi dạng mở/đóng (`<details>`, chạy không cần JS). */
export async function FaqView({ lang }: { lang: Lang }) {
  await connection(); // giờ mở cửa / ngày hôm nay tính theo lúc khách xem, không theo lúc build
  const t = ui[lang];
  const [branch, ordering] = await Promise.all([getMainBranch(), getOrderingSettings()]);
  const items = faqs(lang, branch, ordering);

  return (
    <div className="grid gap-10 md:grid-cols-12 md:gap-16">
      <div className="md:col-span-8">
        <ul className="space-y-3">
          {items.map((f, index) => (
            <li key={f.q}>
              {/* Mỗi câu là một thẻ trắng; câu đang mở có viền đỏ nhạt + nút tròn đỏ. */}
              <details
                className="group rounded-lg bg-white shadow-card ring-1 ring-ink/5 transition-shadow open:shadow-lift open:ring-brand/25"
                data-faq="true"
                open={index === 0}
              >
                <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 rounded-lg px-4 py-3 font-display text-xl font-medium leading-snug text-ink marker:hidden sm:px-5 [&::-webkit-details-marker]:hidden">
                  {f.q}
                  <span
                    aria-hidden="true"
                    className="flex size-8 shrink-0 items-center justify-center rounded-full bg-paper-deep font-sans text-xl leading-none text-brass-ink transition-[rotate,background-color,color] duration-200 group-open:rotate-45 group-open:bg-brand group-open:text-paper"
                  >
                    +
                  </span>
                </summary>
                <div className="max-w-2xl space-y-2 px-4 pb-5 leading-relaxed text-ink-soft sm:px-5">{f.a}</div>
              </details>
            </li>
          ))}
        </ul>
      </div>
      <aside className="md:col-span-4">
        <div className="paper-grain relative overflow-hidden rounded-lg bg-paper-deep p-5 ring-1 ring-line sm:p-6 md:sticky md:top-24">
          <BowlMotif className="steam-rise w-14 text-brand/70" />
          <p className="mt-3 font-display text-xl leading-snug text-ink">{t.stillHaveQuestions}</p>
          {branch && (
            <div className="mt-5 grid grid-cols-2 gap-3 md:grid-cols-1 lg:grid-cols-2">
              <a
                href={`tel:${phoneDigits(branch.phone)}`}
                className="inline-flex min-h-12 items-center justify-center gap-2 rounded-sm bg-brand px-4 font-semibold text-paper shadow-card transition-[background-color,scale] duration-150 hover:bg-brand-dark active:scale-[0.97]"
              >
                <PhoneIcon />
                {t.callNow}
              </a>
              <a
                href={zaloUrl(branch.zaloPhone ?? branch.phone)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-12 items-center justify-center gap-2 rounded-sm bg-ink px-4 font-semibold text-paper shadow-card transition-[background-color,scale] duration-150 hover:bg-ink/85 active:scale-[0.97]"
              >
                <ChatIcon />
                Zalo
              </a>
            </div>
          )}
          <Link href={contactPath(lang)} className={`mt-2 inline-flex min-h-11 items-center ${linkClass}`}>
            {t.contact}
          </Link>
        </div>
      </aside>
    </div>
  );
}

export function FaqViewFallback() {
  return <div aria-hidden="true" className="h-[28rem] bg-paper-deep/60" />;
}

export function faqAlternates() {
  return langAlternates(faqPath("vi"), faqPath("en"));
}
