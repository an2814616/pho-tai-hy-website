import { phoneDigits, zaloUrl } from "@/lib/branch-links";
import { privacyPath, ui, type Lang } from "@/lib/i18n";
import { getMainBranch } from "@/server/dal/branch";

/** Ngày sửa nội dung chính sách gần nhất (YYYY-MM-DD). Đổi nội dung → đổi ngày này. */
export const PRIVACY_UPDATED = "2026-11-12";

type Section = { title: string; body: string[] };

/**
 * Nội dung mô tả **đúng cách website đang hoạt động**: không tài khoản khách, không form, không cookie
 * theo dõi, không nhúng dịch vụ bên thứ ba (font, ảnh tự phục vụ). Thêm tính năng thu thập dữ liệu
 * (đặt bàn, thống kê…) thì PHẢI sửa trang này. Bản nháp – cần người có chuyên môn pháp lý rà lại trước khi ra mắt.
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
      title: "Thông tin chúng tôi thu thập qua website",
      body: [
        "Website chỉ để xem thực đơn, giờ mở cửa, tin tức và cách liên hệ. Website không có tài khoản cho khách, không có biểu mẫu, không nhận đặt bàn hay đặt món trực tuyến, vì vậy chúng tôi không thu thập họ tên, số điện thoại, email hay địa chỉ của anh chị qua website.",
      ],
    },
    {
      title: "Cookie",
      body: [
        "Website không dùng cookie quảng cáo, cookie theo dõi hay công cụ thống kê lượt truy cập. Cookie duy nhất là cookie đăng nhập dành cho nhân viên quản trị nội dung; khách xem website không nhận cookie này.",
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
        "Website không nhúng bản đồ, nút mạng xã hội hay phông chữ từ bên ngoài, nên các dịch vụ trên không nhận thông tin gì khi anh chị chỉ xem trang.",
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
        "Khi website có tính năng mới liên quan đến dữ liệu cá nhân (ví dụ đặt bàn trực tuyến), chúng tôi sẽ cập nhật trang này trước khi áp dụng và ghi rõ ngày cập nhật.",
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
      title: "Information we collect through the website",
      body: [
        "The website is for viewing our menu, opening hours, news and contact details. There are no customer accounts, no forms and no online booking or ordering, so we do not collect your name, phone number, email or address through the website.",
      ],
    },
    {
      title: "Cookies",
      body: [
        "We do not use advertising cookies, tracking cookies or visitor analytics. The only cookie is a sign-in cookie for staff who manage the website's content; visitors never receive it.",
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
        "We do not embed maps, social media buttons or third-party fonts, so these services receive nothing when you simply browse our pages.",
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
        "If we add features that involve personal data (such as online booking), we will update this page before they go live and show the date of the change.",
      ],
    },
  ],
};

/** Mục lục + các phần chính sách; phần "Liên hệ" đọc SĐT/địa chỉ thật từ CMS (trong Suspense). */
export function PrivacySections({ lang }: { lang: Lang }) {
  return (
    <>
      {SECTIONS[lang].map((s, i) => (
        <section key={s.title} aria-labelledby={`p-${i}`} className="mt-10 first:mt-0">
          <h2 id={`p-${i}`} className="font-display text-2xl font-medium text-ink">
            {i + 1}. {s.title}
          </h2>
          {s.body.map((p, j) => (
            <p key={j} className="mt-3 leading-relaxed text-ink-soft">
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
  const branch = await getMainBranch();
  if (!branch) return null;
  return (
    <section aria-labelledby="p-contact" className="mt-10 border-t border-line pt-8">
      <h2 id="p-contact" className="font-display text-2xl font-medium text-ink">
        {lang === "vi" ? "Liên hệ" : "Contact"}
      </h2>
      <address className="mt-3 space-y-1 not-italic leading-relaxed text-ink-soft">
        <p className="font-medium text-ink">{branch.name}</p>
        <p>{branch.address}</p>
        <p>
          {t.phone}:{" "}
          <a href={`tel:${phoneDigits(branch.phone)}`} className="font-medium text-brand underline underline-offset-4">
            {branch.phone}
          </a>{" "}
          ·{" "}
          <a
            href={zaloUrl(branch.zaloPhone ?? branch.phone)}
            target="_blank"
            rel="noopener noreferrer"
            className="font-medium text-brand underline underline-offset-4"
          >
            Zalo
          </a>
        </p>
      </address>
    </section>
  );
}

export function privacyAlternates() {
  return { languages: { vi: privacyPath("vi"), en: privacyPath("en") } };
}
