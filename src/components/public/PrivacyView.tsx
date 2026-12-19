import { ANALYTICS_ENABLED } from "@/lib/analytics";
import { formatPhone, phoneDigits, zaloUrl } from "@/lib/branch-links";
import { privacyPath, ui, langAlternates, type Lang } from "@/lib/i18n";
import { getMainBranch } from "@/server/dal/branch";
import { getOrderingSettings, getSiteSetting } from "@/server/dal/site";

/**
 * Ngày sửa nội dung chính sách gần nhất (YYYY-MM-DD). Đổi nội dung → đổi ngày này.
 * Bật/tắt nhận đơn hay đo lường chỉ bỏ bớt mục, không đổi ngày.
 */
export const PRIVACY_UPDATED = "2026-11-24";

/** `id` đánh dấu mục bị sửa theo cấu hình (đo lường, công tắc nhận đơn) – không dò theo tiêu đề. */
type Section = { id?: "collect" | "order" | "cookies" | "analytics"; title: string; body: string[] };

/**
 * Nội dung mô tả **đúng cách website đang hoạt động**: không tài khoản khách, form duy nhất là đặt món (ADR 0002 –
 * viết sao cho đúng cả khi chủ quán bật hay tắt nhận đơn), website không tự đặt cookie theo dõi, dịch vụ bên thứ ba duy nhất là khung Google Maps (GoogleReviews).
 * Khi bật đo lường (NEXT_PUBLIC_UMAMI_WEBSITE_ID) → `withAnalytics` sửa câu "không thống kê" và thêm mục Umami.
 * Thêm tính năng thu thập dữ liệu (đặt bàn, thống kê…) hoặc đổi thời hạn lưu đơn (`ORDER_RETENTION_DAYS`) thì PHẢI
 * sửa trang này. Bản nháp – cần người có chuyên môn pháp lý rà lại trước khi ra mắt / trước khi bật nhận đơn.
 */
const SECTIONS: Record<Lang, Section[]> = {
  vi: [
    {
      title: "Phạm vi",
      body: [
        "Chính sách này áp dụng cho website chính thức của nhà hàng Phở Tài Hy, gồm bản tiếng Việt và tiếng Anh. Chúng tôi viết ngắn gọn để anh chị biết rõ website làm gì và không làm gì với thông tin của mình.",
      ],
    },
    {
      id: "collect",
      title: "Thông tin chúng tôi thu thập qua website",
      body: [
        "Website không có tài khoản cho khách và không nhận đặt bàn trực tuyến. Khi anh chị chỉ xem thực đơn, giờ mở cửa, tin tức hay cách liên hệ, chúng tôi không thu thập họ tên, số điện thoại, email hay địa chỉ của anh chị.",
        "Biểu mẫu duy nhất trên website là biểu mẫu đặt món (chỉ hiện khi quán đang nhận đơn trực tuyến) – xem mục tiếp theo.",
      ],
    },
    {
      id: "order",
      title: "Khi anh chị đặt món trên website",
      body: [
        "Thông tin thu thập: họ tên, số điện thoại, điểm giao anh chị ghim trên bản đồ và địa chỉ chi tiết (chỉ khi chọn giao tận nơi), ghi chú cho quán, giờ muốn nhận và các món đã chọn. Chúng tôi chỉ lưu các thông tin này khi anh chị đánh dấu ô đồng ý và bấm “Đặt món”.",
        "Bản đồ và phí giao: khi anh chị chọn giao tận nơi, toạ độ điểm giao (và chữ anh chị gõ vào ô tìm địa chỉ) được gửi tới Goong – dịch vụ bản đồ của một công ty Việt Nam – để tìm địa chỉ và tính quãng đường xe máy từ quán. Phí giao tính theo quãng đường này và hiện cùng tổng tiền trước khi anh chị bấm đặt. Nút “Dùng vị trí hiện tại” chỉ lấy vị trí khi anh chị cho phép trên trình duyệt.",
        "Mục đích: chuẩn bị món, gọi điện xác nhận đơn, giao hàng (nếu chọn giao) và liên hệ lại khi đơn có vấn đề. Chúng tôi không dùng thông tin này để quảng cáo, không bán và không chia sẻ cho bên khác; người giao hàng chỉ nhận họ tên, số điện thoại và địa chỉ cần cho việc giao.",
        "Ai được xem: chỉ chủ quán và nhân viên có tài khoản quản trị của quán. Trang theo dõi đơn (mở bằng mã đơn) không hiển thị họ tên, số điện thoại hay địa chỉ.",
        "Thời gian lưu: họ tên, số điện thoại, địa chỉ, toạ độ điểm giao và ghi chú được xoá sau 90 ngày kể từ khi đặt. Sau đó quán chỉ giữ tên món, số tiền và quãng đường giao (không gắn với người đặt) để thống kê bán hàng.",
        "Thanh toán: website không nhận thanh toán và không hỏi thông tin thẻ hay tài khoản ngân hàng. Anh chị trả tiền khi nhận món.",
        "Chống đơn rác: máy chủ dùng tạm địa chỉ IP của anh chị trong khoảng 10 phút để giới hạn số đơn gửi liên tiếp; địa chỉ IP không được lưu cùng đơn hàng.",
        "Muốn huỷ đơn, sửa hoặc xoá thông tin sớm hơn 90 ngày, hoặc rút lại sự đồng ý, anh chị liên hệ quán theo thông tin ở cuối trang.",
      ],
    },
    {
      id: "cookies",
      title: "Cookie và bộ nhớ trình duyệt",
      body: [
        "Website không dùng cookie quảng cáo, cookie theo dõi hay công cụ thống kê lượt truy cập. Cookie duy nhất là cookie đăng nhập dành cho nhân viên quản trị nội dung; khách xem website không nhận cookie này.",
        "Giỏ hàng (tên món, giá, số lượng) được lưu trong bộ nhớ trình duyệt trên chính thiết bị của anh chị, không gửi về máy chủ cho tới khi anh chị đặt món. Giỏ được xoá khi đặt xong, khi anh chị bỏ hết món, hoặc khi xoá dữ liệu trình duyệt.",
        "Nếu anh chị tick “Lưu điểm giao trên máy này”, điểm giao và địa chỉ chi tiết được lưu trong bộ nhớ trình duyệt của chính thiết bị đó để lần sau chọn nhanh; bỏ tick ở lần đặt sau hoặc xoá dữ liệu trình duyệt là xoá.",
        "Sau khi đặt món, mã đơn và giờ đặt (không kèm tên, số điện thoại hay địa chỉ) được lưu trong bộ nhớ trình duyệt của thiết bị đó trong 7 ngày, để anh chị mở lại trang theo dõi đơn ở mục “Đơn của anh/chị” trên trang giỏ hàng. Xoá dữ liệu trình duyệt là xoá.",
      ],
    },
    {
      title: "Nhật ký kỹ thuật của máy chủ",
      body: [
        "Như mọi website, máy chủ có thể tự động ghi lại địa chỉ IP, thời điểm, trang được mở và loại trình duyệt để vận hành ổn định và phát hiện tấn công. Thông tin này không dùng để nhận diện cá nhân hay quảng cáo, không chia sẻ cho bên khác (trừ khi pháp luật yêu cầu) và chỉ được lưu trong thời gian ngắn cần thiết.",
      ],
    },
    {
      title: "Liên kết đến dịch vụ bên ngoài",
      body: [
        "Khi anh chị bấm Chỉ đường (Google Maps), Nhắn Zalo hoặc các liên kết Facebook, Instagram, TikTok, anh chị rời khỏi website của quán; việc xử lý dữ liệu khi đó theo chính sách riêng của các dịch vụ này.",
        "Trang chủ, Giới thiệu và Liên hệ có khung Google Maps hiện điểm đánh giá và bản đồ của quán. Khi khung này hiện ra, trình duyệt của anh chị kết nối trực tiếp tới Google; Google nhận địa chỉ IP, loại trình duyệt và có thể dùng cookie theo chính sách quyền riêng tư của Google. Ngoài khung này, website không nhúng nút mạng xã hội hay phông chữ từ bên ngoài.",
      ],
    },
    {
      title: "Khi anh chị liên hệ quán",
      body: [
        "Nếu anh chị gọi điện hoặc nhắn Zalo cho quán, chúng tôi chỉ dùng thông tin anh chị cung cấp để trả lời và phục vụ anh chị. Chúng tôi không bán và không chia sẻ thông tin này cho bên khác.",
      ],
    },
    {
      title: "Quyền của anh chị",
      body: [
        "Theo Luật Bảo vệ dữ liệu cá nhân năm 2025 và các văn bản hướng dẫn, anh chị có quyền được biết, được truy cập, yêu cầu chỉnh sửa, xoá dữ liệu cá nhân của mình, rút lại sự đồng ý và khiếu nại. Để thực hiện các quyền này, vui lòng liên hệ quán theo thông tin bên dưới.",
      ],
    },
    {
      title: "Thay đổi chính sách",
      body: [
        "Khi website có tính năng mới liên quan đến dữ liệu cá nhân (ví dụ đặt bàn trực tuyến) hoặc thay đổi cách xử lý đơn hàng, chúng tôi sẽ cập nhật trang này trước khi áp dụng và ghi rõ ngày cập nhật.",
      ],
    },
  ],
  en: [
    {
      title: "Scope",
      body: [
        "This policy covers the official website of Phở Tài Hy restaurant, in Vietnamese and English. We keep it short so you know exactly what the website does and does not do with your information.",
      ],
    },
    {
      id: "collect",
      title: "Information we collect through the website",
      body: [
        "There are no customer accounts and no online table booking. When you simply browse our menu, opening hours, news or contact details, we do not collect your name, phone number, email or address.",
        "The only form on the website is the order form (shown only while we accept online orders) – see the next section.",
      ],
    },
    {
      id: "order",
      title: "When you order through the website",
      body: [
        "What we collect: your name, phone number, the delivery point you pin on the map and your address details (only if you choose delivery), your note to the kitchen, the time you want your order and the dishes you chose. We store this only after you tick the consent box and press “Place order”.",
        "Map and delivery fee: when you choose delivery, the coordinates of your delivery point (and what you type into the address search) are sent to Goong – a map service run by a Vietnamese company – to find addresses and calculate the motorbike route from the restaurant. The delivery fee is based on that distance and is shown with the total before you place the order. “Use my location” only reads your location if you allow it in your browser.",
        "Why: to prepare your food, call you to confirm, deliver it (if you chose delivery) and contact you if there is a problem with the order. We do not use it for advertising and do not sell or share it; the person delivering only receives the name, phone number and address needed for the delivery.",
        "Who can see it: only the owner and staff with a restaurant admin account. The order status page (opened with your order code) does not show your name, phone number or address.",
        "How long we keep it: your name, phone number, address, delivery coordinates and note are deleted 90 days after the order. After that we keep only the dishes, amounts and delivery distance (not linked to you) for sales statistics.",
        "Payment: the website does not take payments and never asks for card or bank details. You pay when you receive your order.",
        "Spam protection: the server briefly keeps your IP address in memory for about 10 minutes to limit repeated orders; it is not stored with your order.",
        "To cancel an order, correct or delete your details before the 90 days, or withdraw your consent, please contact us using the details at the end of this page.",
      ],
    },
    {
      id: "cookies",
      title: "Cookies and browser storage",
      body: [
        "We do not use advertising cookies, tracking cookies or visitor analytics. The only cookie is a sign-in cookie for staff who manage the website's content; visitors never receive it.",
        "Your cart (dish names, prices, quantities) is kept in your browser's storage on your own device and is not sent to our server until you place the order. It is cleared once the order is placed, when you remove all items, or when you clear your browser data.",
        "If you tick “Save this delivery point on this device”, the point and address details are kept in that device's browser storage for next time; untick it on your next order or clear your browser data to remove it.",
        "After you order, the order code and time (without your name, phone number or address) are kept in that device's browser storage for 7 days so you can reopen the order tracking page from “Your orders” on the cart page. Clear your browser data to remove them.",
      ],
    },
    {
      title: "Server logs",
      body: [
        "Like any website, our server may automatically record your IP address, the time, the page requested and your browser type to keep the site running and to detect attacks. This is not used to identify you or for advertising, is not shared with anyone (unless required by law) and is kept only for a short period.",
      ],
    },
    {
      title: "Links to other services",
      body: [
        "When you tap Directions (Google Maps), Zalo or our Facebook, Instagram or TikTok links, you leave our website and those services' own privacy policies apply.",
        "The home, About and Contact pages include a Google Maps frame showing our rating and location. When it loads, your browser connects directly to Google, which receives your IP address and browser type and may use cookies under Google's privacy policy. Apart from this frame we do not embed social media buttons or third-party fonts.",
      ],
    },
    {
      title: "When you contact us",
      body: [
        "If you call or message us on Zalo, we only use what you tell us to reply and to serve you. We do not sell or share it with anyone else.",
      ],
    },
    {
      title: "Your rights",
      body: [
        "Under Vietnam's 2025 Personal Data Protection Law and its implementing regulations, you have the right to be informed, to access, correct and delete your personal data, to withdraw consent and to complain. To exercise these rights, please contact us using the details below.",
      ],
    },
    {
      title: "Changes to this policy",
      body: [
        "If we add features that involve personal data (such as online booking) or change how we handle orders, we will update this page before the change takes effect and show the date of the change.",
      ],
    },
  ],
};

/** Mục "Thống kê lượt truy cập" + câu cookie thay thế, dùng khi đã bật Umami. */
const ANALYTICS_TEXT: Record<Lang, { cookies: string; section: Section }> = {
  vi: {
    cookies:
      "Website không dùng cookie quảng cáo hay cookie theo dõi. Cookie duy nhất là cookie đăng nhập dành cho nhân viên quản trị nội dung; khách xem website không nhận cookie này.",
    section: {
      id: "analytics",
      title: "Thống kê lượt truy cập",
      body: [
        "Để biết khách hay xem món nào và nút nào hữu ích, website dùng Umami – công cụ thống kê không dùng cookie, không lưu địa chỉ IP và không nhận diện từng người.",
        "Umami chỉ đếm ẩn danh: trang được xem, trang dẫn anh chị tới (ví dụ Google, Facebook), loại thiết bị và trình duyệt, quốc gia hoặc thành phố ước lượng, và các lượt bấm Gọi, Zalo, Chỉ đường, Thêm vào giỏ, Đặt món (kèm số phần và tiền món của đơn – không kèm họ tên, số điện thoại hay địa chỉ).",
        "Số liệu được lưu trên máy chủ của Umami (Umami Software, Inc.) ở nước ngoài, chỉ dùng để cải thiện website và thực đơn, không dùng để quảng cáo và không chia sẻ cho bên khác. Trình chặn quảng cáo có thể chặn Umami; website vẫn dùng bình thường.",
      ],
    },
  },
  en: {
    cookies:
      "We do not use advertising or tracking cookies. The only cookie is a sign-in cookie for staff who manage the website's content; visitors never receive it.",
    section: {
      id: "analytics",
      title: "Visitor statistics",
      body: [
        "To learn which dishes people look at and which buttons help, we use Umami – an analytics tool that uses no cookies, does not store IP addresses and does not identify individual visitors.",
        "Umami only counts anonymously: pages viewed, the site that sent you (e.g. Google, Facebook), device and browser type, an estimated country or city, and taps on Call, Zalo, Directions, Add to cart and Place order (with the number of portions and food total of the order – never your name, phone number or address).",
        "The statistics are stored on servers run by Umami (Umami Software, Inc.) outside Vietnam, used only to improve the website and menu, never for advertising and never shared with anyone else. Ad blockers may block Umami; the website still works normally.",
      ],
    },
  },
};

/** Bật đo lường → câu cookie đầu tiên bỏ ý "không thống kê", thêm mục Umami ngay sau mục cookie. */
function withAnalytics(sections: Section[], lang: Lang): Section[] {
  const text = ANALYTICS_TEXT[lang];
  return sections.flatMap((section) =>
    section.id === "cookies" ? [{ ...section, body: [text.cookies, ...section.body.slice(1)] }, text.section] : [section],
  );
}

/** Câu thay thế khi chủ quán TẮT nhận đơn (web chỉ giới thiệu): không còn biểu mẫu, giỏ hàng hay mã đơn. */
const NO_ORDERING_TEXT: Record<Lang, { collect: string; analyticsTaps: string }> = {
  vi: {
    collect: "Website không có biểu mẫu nào thu thập thông tin của anh chị.",
    analyticsTaps:
      "Umami chỉ đếm ẩn danh: trang được xem, trang dẫn anh chị tới (ví dụ Google, Facebook), loại thiết bị và trình duyệt, quốc gia hoặc thành phố ước lượng, và các lượt bấm Gọi, Zalo, Chỉ đường.",
  },
  en: {
    collect: "The website has no forms that collect your information.",
    analyticsTaps:
      "Umami only counts anonymously: pages viewed, the site that sent you (e.g. Google, Facebook), device and browser type, an estimated country or city, and taps on Call, Zalo and Directions.",
  },
};

/**
 * Tắt nhận đơn → bỏ mục đặt món, câu biểu mẫu đặt món, các câu giỏ hàng / điểm giao / mã đơn trong mục cookie,
 * và lượt bấm "Thêm vào giỏ, Đặt món" trong mục Umami. Bật lại → nội dung đầy đủ như cũ.
 */
function withoutOrdering(sections: Section[], lang: Lang): Section[] {
  const text = NO_ORDERING_TEXT[lang];
  return sections.flatMap((section): Section[] => {
    switch (section.id) {
      case "order":
        return [];
      case "collect":
        return [{ ...section, body: [section.body[0], text.collect] }];
      case "cookies":
        return [{ ...section, body: [section.body[0]] }];
      case "analytics":
        return [{ ...section, body: [section.body[0], text.analyticsTaps, ...section.body.slice(2)] }];
      default:
        return [section];
    }
  });
}

/** Mục lục + các phần chính sách; phần "Liên hệ" đọc SĐT/địa chỉ thật từ CMS (trong Suspense). */
export async function PrivacySections({ lang }: { lang: Lang }) {
  const { orderingEnabled } = await getOrderingSettings();
  const all = ANALYTICS_ENABLED ? withAnalytics(SECTIONS[lang], lang) : SECTIONS[lang];
  const sections = orderingEnabled ? all : withoutOrdering(all, lang);
  return (
    <>
      {sections.map((s, i) => (
        <section key={s.title} aria-labelledby={`p-${i}`} className="mt-10 first:mt-0">
          <h2 id={`p-${i}`} className="flex items-baseline gap-3 font-display text-2xl font-medium leading-snug text-paper">
            <span className="flex size-8 shrink-0 translate-y-0.5 items-center justify-center self-start rounded-full bg-paper/10 font-sans text-sm font-semibold text-brass-light ring-1 ring-paper/15">
              {i + 1}
            </span>
            {s.title}
          </h2>
          {s.body.map((p, j) => (
            <p key={j} className="mt-3 leading-relaxed text-paper/75 sm:pl-11">
              {p}
            </p>
          ))}
        </section>
      ))}
    </>
  );
}

export async function PrivacyContact({ lang }: { lang: Lang }) {
  const t = ui[lang];
  const [branch, site] = await Promise.all([getMainBranch(), getSiteSetting()]);
  if (!branch) return null;
  const socials = [
    { label: "Facebook", href: site?.facebookUrl },
    { label: "TikTok", href: site?.tiktokUrl },
  ].filter((s): s is { label: string; href: string } => Boolean(s.href));
  return (
    <section aria-labelledby="p-contact" className="mt-12 rounded-lg bg-card p-5 shadow-card ring-1 ring-paper/10 sm:p-6">
      <h2 id="p-contact" className="font-display text-2xl font-medium text-paper">
        {lang === "vi" ? "Liên hệ" : "Contact"}
      </h2>
      <address className="mt-3 space-y-1 not-italic leading-relaxed text-paper/75">
        <p className="font-medium text-paper">{branch.name}</p>
        <p>{branch.address}</p>
        <p>
          {t.phone}:{" "}
          <a href={`tel:${phoneDigits(branch.phone)}`} className="inline-flex min-h-11 items-center font-medium text-brass-light underline underline-offset-4">
            {formatPhone(branch.phone)}
          </a>{" "}
          ·{" "}
          <a
            href={zaloUrl(branch.zaloPhone ?? branch.phone)}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-11 items-center font-medium text-brass-light underline underline-offset-4"
          >
            Zalo
          </a>
        </p>
        {socials.length > 0 && (
          <p>
            {lang === "vi" ? "Mạng xã hội" : "Social media"}:{" "}
            {socials.map((s, i) => (
              <span key={s.label}>
                {i > 0 && " · "}
                <a
                  href={s.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-11 items-center font-medium text-brass-light underline underline-offset-4"
                >
                  {s.label}
                </a>
              </span>
            ))}
          </p>
        )}
      </address>
    </section>
  );
}

export function privacyAlternates(lang: Lang) {
  return langAlternates(lang, privacyPath("vi"), privacyPath("en"));
}
