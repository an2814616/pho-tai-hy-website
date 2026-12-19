import Link from "next/link";
import { connection } from "next/server";
import { Suspense, type ReactNode } from "react";
import { directionsUrl, formatPhone, phoneDigits, zaloUrl } from "@/lib/branch-links";
import { DAY_NAMES, describeInterval, formatShopDate, shopNow, uniformHours, WEEK_ORDER } from "@/lib/hours";
import { cartPath, contactPath, ENGLISH_ENABLED, faqPath, formatPrice, menuPath, langAlternates, pick, ui, type Lang } from "@/lib/i18n";
import { menuPriceRange } from "@/lib/menu-price";
import { formatKm } from "@/lib/order-pricing";
import { getMainBranch, type PublicBranch } from "@/server/dal/branch";
import { getPublicMenu } from "@/server/dal/menu";
import { getOrderingSettings, getSiteSetting, type OrderingSettings, type PublicSiteSetting } from "@/server/dal/site";
import { BowlMotif, ChatIcon, FacebookIcon, PhoneIcon, TikTokIcon } from "./icons";
import { ShopClock } from "./ShopClock";

type PriceRange = ReturnType<typeof menuPriceRange>;
type Faq = { q: string; a: ReactNode };

const linkClass = "font-medium text-brass-light underline underline-offset-4 hover:text-paper";

/**
 * Chỉ gồm câu trả lời lấy từ dữ liệu thật (giờ, địa chỉ, SĐT trong CMS) hoặc từ cách website hoạt động.
 * Câu đặt món / mang về / giao hàng đọc công tắc trong CMS (ADR 0002). Câu còn chờ chủ quán xác nhận
 * (đỗ xe, món chay, dị ứng…) chưa đưa lên – xem docs/HANDOFF.md.
 */
function faqs(
  lang: Lang,
  branch: PublicBranch | null,
  ordering: OrderingSettings,
  range: PriceRange,
  site: PublicSiteSetting | null,
): Faq[] {
  const t = ui[lang];
  const vi = lang === "vi";

  const everyDay = branch && uniformHours(branch.openingHours);
  const hours = branch && (
    <>
      {everyDay ? (
        // Cả tuần cùng giờ → một câu + dòng "sống" theo giờ hiện tại.
        <>
          <p>
            {t.openEveryDay}: <strong className="text-paper">{describeInterval(everyDay, lang)}</strong>.
          </p>
          <ShopClock weekly={branch.openingHours} special={branch.specialHours} lang={lang} className="text-sm" />
        </>
      ) : (
        // Giờ tuần (giờ thường, chưa tính ngày đặc biệt); dòng hôm nay nền đỏ như trang chủ / Liên hệ.
        <Suspense fallback={<WeekHours branch={branch} lang={lang} today={null} />}>
          <LiveWeekHours branch={branch} lang={lang} />
        </Suspense>
      )}
      {branch.hoursNoteVi && (
        <p className="mt-2 whitespace-pre-line">{pick(branch.hoursNoteVi, branch.hoursNoteEn, lang)}</p>
      )}
    </>
  );

  const contactLine = branch && (
    <>
      <a href={`tel:${phoneDigits(branch.phone)}`} className={linkClass}>
        {formatPhone(branch.phone)}
      </a>{" "}
      {vi ? "hoặc" : "or"}{" "}
      <a href={zaloUrl(branch.zaloPhone ?? branch.phone)} target="_blank" rel="noopener noreferrer" className={linkClass}>
        {vi ? "nhắn Zalo" : "message us on Zalo"}
      </a>
    </>
  );

  const contactChannels = [
    branch && { label: vi ? `Gọi ${formatPhone(branch.phone)}` : `Call ${formatPhone(branch.phone)}`, href: `tel:${phoneDigits(branch.phone)}`, Icon: PhoneIcon, external: false },
    branch && { label: "Zalo", href: zaloUrl(branch.zaloPhone ?? branch.phone), Icon: ChatIcon, external: true },
    site?.facebookUrl && { label: "Facebook", href: site.facebookUrl, Icon: FacebookIcon, external: true },
    site?.tiktokUrl && { label: "TikTok", href: site.tiktokUrl, Icon: TikTokIcon, external: true },
  ].filter((c) => Boolean(c)) as { label: string; href: string; Icon: typeof PhoneIcon; external: boolean }[];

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
          <Suspense fallback={null}>
            <UpcomingChanges branch={branch} lang={lang} />
          </Suspense>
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
    // Chỉ hỏi khi quán bật nhận đơn trong CMS (ADR 0002); tắt = web chỉ giới thiệu, không nhắc đặt hàng online.
    ordering.orderingEnabled && {
      q: vi ? "Có đặt món mang về hoặc giao tận nơi qua website không?" : "Can I order takeaway or delivery online?",
      a: (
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
      ),
    },
    {
      q: vi ? "Giá các món là bao nhiêu?" : "How much are the dishes?",
      a: (
        <p>
          {range &&
            (vi
              ? `Món ở quán có giá từ ${formatPrice(range.low, lang)} đến ${formatPrice(range.high, lang)}. `
              : `Dishes cost from ${formatPrice(range.low, lang)} to ${formatPrice(range.high, lang)}. `)}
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
    // Bản EN đang ẩn (không có nút EN) → không mời khách bấm.
    ENGLISH_ENABLED && {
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
    // Câu cuối: các kênh liên hệ (thay câu "món đang hết" – yêu cầu chủ quán 05/12/2026).
    contactChannels.length > 0 && {
      q: vi ? "Muốn hỏi thêm thì liên hệ quán qua đâu?" : "How else can I reach you?",
      a: (
        <>
          <p>
            {vi
              ? "Anh chị gọi điện, nhắn Zalo hoặc nhắn tin qua Facebook, TikTok của quán – quán trả lời sớm nhất có thể."
              : "Call us, message us on Zalo, or reach us on Facebook or TikTok – we reply as soon as we can."}
          </p>
          <ul className="flex flex-wrap gap-2 pt-1">
            {contactChannels.map(({ label, href, Icon, external }) => (
              <li key={label}>
                <a
                  href={href}
                  {...(external && { target: "_blank", rel: "noopener noreferrer" })}
                  className="inline-flex min-h-11 items-center gap-2 rounded-full bg-brand px-4 font-medium text-paper shadow-card transition-colors hover:bg-brand-dark active:bg-brand-dark"
                >
                  <Icon width={18} height={18} />
                  {label}
                </a>
              </li>
            ))}
          </ul>
        </>
      ),
    },
  ];
  return list.filter((f): f is Faq => Boolean(f));
}

/** Trang Hỏi đáp: danh sách câu hỏi dạng mở/đóng (`<details>`, chạy không cần JS). */
export async function FaqView({ lang }: { lang: Lang }) {
  const t = ui[lang];
  const [branch, ordering, menu, site] = await Promise.all([
    getMainBranch(),
    getOrderingSettings(),
    getPublicMenu(),
    getSiteSetting(),
  ]);
  const items = faqs(lang, branch, ordering, menuPriceRange(menu), site);

  return (
    <div className="grid gap-10 md:grid-cols-12 md:gap-16">
      <div className="md:col-span-8">
        <ul className="space-y-3">
          {items.map((f, index) => (
            <li key={f.q}>
              {/* Mỗi câu là một thẻ trắng; câu đang mở có viền đỏ nhạt + nút tròn đỏ. */}
              <details
                className="group rounded-lg bg-card shadow-card ring-1 ring-paper/10 transition-shadow open:shadow-lift open:ring-brass-light/25"
                data-faq="true"
                open={index === 0}
              >
                <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 rounded-lg px-4 py-3 font-display text-xl font-medium leading-snug text-paper marker:hidden sm:px-5 [&::-webkit-details-marker]:hidden">
                  {f.q}
                  <span
                    aria-hidden="true"
                    className="flex size-8 shrink-0 items-center justify-center rounded-full bg-paper/10 font-sans text-xl leading-none text-brass-light transition-[rotate,background-color,color] duration-200 group-open:rotate-45 group-open:bg-brand group-open:text-paper"
                  >
                    +
                  </span>
                </summary>
                <div className="max-w-2xl space-y-2 px-4 pb-5 leading-relaxed text-paper/75 sm:px-5">{f.a}</div>
              </details>
            </li>
          ))}
        </ul>
      </div>
      <aside className="md:col-span-4">
        <div className="relative overflow-hidden rounded-lg bg-paper/10 p-5 ring-1 ring-paper/15 sm:p-6 md:sticky md:top-24">
          <BowlMotif className="steam-rise w-14 text-brass-light/70" />
          <p className="mt-3 font-display text-xl leading-snug text-paper">{t.stillHaveQuestions}</p>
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
                className="inline-flex min-h-12 items-center justify-center gap-2 rounded-sm bg-paper/10 px-4 font-semibold text-paper shadow-card transition-[background-color,scale] duration-150 hover:bg-paper/20 active:scale-[0.97]"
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

type LiveProps = { branch: PublicBranch; lang: Lang };

/** Giờ tuần có tô dòng hôm nay – tính theo lúc khách xem, không theo lúc build. */
async function LiveWeekHours({ branch, lang }: LiveProps) {
  await connection();
  return <WeekHours branch={branch} lang={lang} today={shopNow().dayOfWeek} />;
}

function WeekHours({ branch, lang, today }: LiveProps & { today: number | null }) {
  const t = ui[lang];
  return (
    <ul className="mt-1 max-w-sm space-y-1">
      {WEEK_ORDER.map((dow) => {
        const day = branch.openingHours.find((d) => d.dayOfWeek === dow);
        const interval = day && !day.isClosed ? { opens: day.opensMinute, closes: day.closesMinute } : null;
        const isToday = dow === today;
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
            <span className={`whitespace-nowrap tabular-nums ${isToday ? "" : "text-paper"}`}>{describeInterval(interval, lang)}</span>
          </li>
        );
      })}
    </ul>
  );
}

/** Ngày nghỉ / đổi giờ sắp tới (tối đa 3). */
async function UpcomingChanges({ branch, lang }: LiveProps) {
  await connection();
  const t = ui[lang];
  const today = shopNow().date;
  const upcoming = branch.specialHours.filter((s) => s.date >= today).slice(0, 3);
  if (upcoming.length === 0) return null;
  return (
    <ul className="mt-2 space-y-1">
      {upcoming.map((s) => (
        <li key={s.date}>
          {formatShopDate(s.date, lang)}:{" "}
          <span className="text-paper">
            {s.isClosed || s.opensMinute === null || s.closesMinute === null
              ? t.closedAllDay
              : describeInterval({ opens: s.opensMinute, closes: s.closesMinute }, lang)}
          </span>
          {s.noteVi && ` · ${pick(s.noteVi, s.noteEn, lang)}`}
        </li>
      ))}
    </ul>
  );
}

export function faqAlternates(lang: Lang) {
  return langAlternates(lang, faqPath("vi"), faqPath("en"));
}
