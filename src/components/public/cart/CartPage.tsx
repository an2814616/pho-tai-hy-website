import Link from "next/link";
import { connection } from "next/server";
import { directionsUrl, formatPhone, phoneDigits, zaloUrl } from "@/lib/branch-links";
import { describeNextChange, isOpenAt, nextChange } from "@/lib/hours";
import { menuPath, pick, ui, type Lang } from "@/lib/i18n";
import { orderUi } from "@/lib/order-i18n";
import { pickupSlots } from "@/lib/order-slots";
import { getMainBranch } from "@/server/dal/branch";
import { getPublicMenu } from "@/server/dal/menu";
import { getOrderingSettings } from "@/server/dal/site";
import { CartView, type CatalogEntry } from "./CartView";
import { RecentOrders } from "./RecentOrders";

/**
 * Trang giỏ hàng (gọi trong `<Suspense>`): đọc thực đơn, công tắc nhận đơn và giờ mở cửa **lúc có request**
 * rồi giao cho client. Giá hiển thị lấy từ đây (DB), không lấy từ giỏ trong trình duyệt.
 */
export async function CartPage({ lang }: { lang: Lang }) {
  await connection(); // giờ mở cửa / ngày hôm nay tính theo lúc khách xem, không theo lúc build
  const t = orderUi[lang];
  const [ordering, categories, branch] = await Promise.all([getOrderingSettings(), getPublicMenu(), getMainBranch()]);

  if (!ordering.orderingEnabled || !branch) {
    return (
      <div className="max-w-xl space-y-5">
        <p className="text-lg text-paper/75">{t.orderingOff}</p>
        {branch && <ContactButtons lang={lang} branch={branch} />}
        <RecentOrders lang={lang} />
      </div>
    );
  }

  const catalog: Record<string, CatalogEntry> = {};
  for (const category of categories) {
    for (const item of category.items) {
      catalog[item.slug] = {
        nameVi: item.nameVi,
        nameEn: item.nameEn,
        price: item.price,
        isAvailable: item.isAvailable,
        optionGroups: category.optionGroups,
      };
    }
  }

  const isOpen = isOpenAt(branch.openingHours, branch.specialHours);
  const slots = isOpen ? pickupSlots(branch.openingHours, branch.specialHours).map((slot) => slot.value) : [];

  return (
    <>
    <CartView
      lang={lang}
      catalog={catalog}
      isOpen={isOpen}
      statusText={describeNextChange(nextChange(branch.openingHours, branch.specialHours), lang)}
      slots={slots}
      deliveryEnabled={ordering.deliveryEnabled}
      deliveryNote={
        ordering.deliveryNoteVi ? pick(ordering.deliveryNoteVi, ordering.deliveryNoteEn, lang) : null
      }
      pricing={ordering.pricing}
      shopLocation={ordering.shopLocation}
      shopLabel={branch.name}
      menuHref={menuPath(lang)}
    />
    {/* Đơn gần đây + tra cứu mã đơn – hiện cả khi giỏ trống (khách quay lại xem đơn đã đặt). */}
    <RecentOrders lang={lang} />
    </>
  );
}

function ContactButtons({
  lang,
  branch,
}: {
  lang: Lang;
  branch: NonNullable<Awaited<ReturnType<typeof getMainBranch>>>;
}) {
  const t = ui[lang];
  const button =
    "inline-flex min-h-11 items-center rounded-sm border border-brass-light px-4 font-medium text-brass-light hover:bg-brand hover:text-paper";
  return (
    <div className="flex flex-wrap gap-3">
      <a href={`tel:${phoneDigits(branch.phone)}`} className={button}>
        {t.callNow} {formatPhone(branch.phone)}
      </a>
      <a href={zaloUrl(branch.zaloPhone ?? branch.phone)} target="_blank" rel="noopener noreferrer" className={button}>
        {t.zaloChat}
      </a>
      <a href={directionsUrl(branch)} target="_blank" rel="noopener noreferrer" className={button}>
        {t.directions}
      </a>
      <Link href={menuPath(lang)} className={button}>
        {t.viewMenu}
      </Link>
    </div>
  );
}

export function CartPageFallback({ lang }: { lang: Lang }) {
  return (
    <p role="status" className="py-12 text-center text-paper/75">
      {ui[lang].loading}
    </p>
  );
}
