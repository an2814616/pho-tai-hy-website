import Link from "next/link";
import { ENGLISH_ENABLED, formatPrice, menuPath, pick, ui, type Lang } from "@/lib/i18n";
import { menuPriceRange } from "@/lib/menu-price";
import { getPublicMenu, getSignatureItems } from "@/server/dal/menu";
import { getOrderingSettings } from "@/server/dal/site";
import { faqJsonLd } from "@/server/seo/jsonld";
import { JsonLd } from "./StructuredData";

/** `a`: chữ thuần, trả lời thẳng ngay câu đầu – vừa hiện trên trang vừa đưa vào JSON-LD FAQPage cho Google và trợ lý AI. */
type Faq = { q: string; a: string; menuLink?: boolean };

/**
 * Chỉ gồm điều chủ quán đã xác nhận hoặc lấy từ dữ liệu thật. Không lặp địa chỉ, giờ, số điện thoại – đã nằm ngay phía
 * trên trong trang Liên hệ. Chưa xác nhận (món chay, dị ứng…) thì chưa đưa lên.
 */
async function faqs(lang: Lang): Promise<Faq[]> {
  const vi = lang === "vi";
  const [menu, signature, ordering] = await Promise.all([getPublicMenu(), getSignatureItems(4), getOrderingSettings()]);
  const range = menuPriceRange(menu);
  const dishes = signature
    .map((item) => `${pick(item.nameVi, item.nameEn, lang)} (${formatPrice(item.price, lang, item.priceMax)})`)
    .join(", ");

  const list: (Faq | false | null)[] = [
    {
      q: vi ? "Đi nhóm đông có giữ chỗ trước được không?" : "Can I reserve a table for a large group?",
      a: vi
        ? "Anh chị gọi điện hoặc nhắn Zalo cho quán, báo số người và giờ đến để quán sắp xếp. Website không nhận đặt bàn."
        : "Call us or message us on Zalo with your group size and arrival time and we will arrange it. The website does not take bookings.",
    },
    {
      q: vi ? "Quán có chỗ đậu ô tô không?" : "Is there parking for cars?",
      a: vi ? "Có. Quán có chỗ đậu ô tô thoải mái." : "Yes, there is plenty of space to park a car.",
    },
    range && {
      q: vi ? "Một tô phở ở quán giá bao nhiêu?" : "How much does a bowl cost?",
      a: vi
        ? `Các món ở Phở Tài Hy có giá từ ${formatPrice(range.low, lang)} đến ${formatPrice(range.high, lang)}. Giá từng món có trên trang Thực đơn và là giá đang bán tại quán.`
        : `Dishes at Phở Tài Hy cost from ${formatPrice(range.low, lang)} to ${formatPrice(range.high, lang)}. The Menu page lists the current price of every dish.`,
      menuLink: true,
    },
    dishes.length > 0 && {
      q: vi ? "Lần đầu đến quán nên ăn món gì?" : "What should I try on my first visit?",
      a: vi ? `Các món quán gợi ý: ${dishes}.` : `The dishes we recommend: ${dishes}.`,
      menuLink: true,
    },
    {
      q: vi ? "Quán có nhận chuyển khoản không?" : "Do you accept bank transfers?",
      a: vi
        ? "Có. Anh chị nhắn Zalo cho quán trước để được hướng dẫn."
        : "Yes. Please message us on Zalo first and we will guide you.",
    },
    {
      q: vi ? "Quán có xuất hoá đơn không?" : "Can you issue an invoice?",
      a: vi
        ? "Có. Anh chị nhắn Zalo cho quán trước để báo thông tin xuất hoá đơn."
        : "Yes. Please message us on Zalo first with your invoice details.",
    },
    !ordering.orderingEnabled && {
      q: vi ? "Có đặt món qua website được không?" : "Can I order food on the website?",
      a: vi
        ? "Không. Website để xem thực đơn, giá và thông tin của quán, không nhận đơn trực tuyến. Mời anh chị ghé quán."
        : "No. The website shows our menu, prices and information only and does not take online orders. Please visit us at the restaurant.",
    },
    {
      q: vi ? "Ngày lễ, Tết quán có mở cửa không?" : "Are you open on public holidays and Tết?",
      a: vi
        ? "Ngày nghỉ và ngày đổi giờ được báo trước ở mục Giờ mở cửa trên trang Liên hệ."
        : "Closures and changed hours are announced under Opening hours on the Contact page.",
    },
    ENGLISH_ENABLED && {
      q: vi ? "Có thực đơn tiếng Anh cho khách nước ngoài không?" : "Is there a Vietnamese version of this website?",
      a: vi
        ? "Có. Bấm EN ở đầu trang để xem website và thực đơn bằng tiếng Anh."
        : "Yes. Tap VI at the top of the page to switch to Vietnamese.",
    },
  ];
  return list.filter((f): f is Faq => Boolean(f));
}

/** Hỏi đáp trong trang Liên hệ: danh sách mở / đóng bằng `<details>`, chạy không cần JS. */
export async function FaqSection({ lang }: { lang: Lang }) {
  const t = ui[lang];
  const items = await faqs(lang);
  return (
    <section id="hoi-dap" aria-labelledby="faq-title" className="scroll-mt-20">
      <JsonLd data={faqJsonLd(items, lang)} />
      <h2 id="faq-title" className="font-display text-3xl font-medium text-paper md:text-4xl">
        {t.faqTitle}
      </h2>
      <ul className="mt-5 grid items-start gap-3 md:mt-7 md:grid-cols-2 md:gap-4">
        {items.map((f) => (
          <li key={f.q}>
            <details
              className="group rounded-lg bg-card shadow-card ring-1 ring-paper/10 transition-shadow open:shadow-lift open:ring-brass-light/25"
              data-faq="true"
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
              <div className="px-4 pb-5 leading-relaxed text-paper/75 sm:px-5">
                <p>{f.a}</p>
                {f.menuLink && (
                  <Link
                    href={menuPath(lang)}
                    className="inline-flex min-h-11 items-center font-medium text-brass-light underline underline-offset-4 hover:text-paper"
                  >
                    {t.viewMenu}
                  </Link>
                )}
              </div>
            </details>
          </li>
        ))}
      </ul>
    </section>
  );
}
