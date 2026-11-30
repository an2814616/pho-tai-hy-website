import { formatPrice, ui, type Lang } from "@/lib/i18n";
import { mediaDefaultSrc, mediaSrcSet, PHONE_FULL_WIDTH } from "@/lib/media";
import { menuPriceRange } from "@/lib/menu-price";
import { SEED_ADDRESS } from "@/lib/placeholders";
import { getMainBranch } from "@/server/dal/branch";
import { getPublicMenu } from "@/server/dal/menu";
import { getPageBannerImage } from "@/server/dal/site";

/**
 * Bìa trang Thực đơn (kiểu bìa tạp chí): ảnh đầu trang chọn ở CMS, H1 có tên món + thành phố, một dòng số liệu thật
 * (số món · khoảng giá · địa chỉ). Dữ liệu đều có cache → nằm sẵn trong khung tĩnh. Ảnh chỉ để trang trí → alt rỗng.
 */
export async function MenuHero({ lang }: { lang: Lang }) {
  const t = ui[lang];
  const [image, categories, branch] = await Promise.all([getPageBannerImage("menu"), getPublicMenu(), getMainBranch()]);
  const count = categories.reduce((sum, category) => sum + category.items.length, 0);
  const range = menuPriceRange(categories);
  const facts = [
    count > 0 && `${count} ${count === 1 ? t.dishOne : t.dishMany}`,
    range &&
      (range.low === range.high
        ? formatPrice(range.low, lang)
        : `${formatPrice(range.low, lang)} – ${formatPrice(range.high, lang)}`),
    branch && branch.address !== SEED_ADDRESS && branch.address,
  ].filter((fact): fact is string => Boolean(fact));

  return (
    <header
      className={`relative isolate flex min-h-[min(60svh,26rem)] items-end overflow-hidden text-paper md:min-h-[min(70svh,36rem)] ${
        image ? "bg-ink" : "pattern-anise bg-table"
      }`}
    >
      {image && (
        // eslint-disable-next-line @next/next/no-img-element -- ảnh đã nén sẵn nhiều cỡ bằng sharp, phục vụ qua /media
        <img
          src={mediaDefaultSrc(image)}
          srcSet={mediaSrcSet(image)}
          sizes={`(min-width: 768px) 100vw, ${PHONE_FULL_WIDTH}`}
          alt=""
          width={image.width}
          height={image.height}
          fetchPriority="high"
          className="absolute inset-0 -z-20 h-full w-full object-cover object-bottom"
        />
      )}
      <div
        aria-hidden="true"
        className="absolute inset-0 -z-10 bg-[linear-gradient(to_bottom,rgb(29_25_22/0.3),rgb(29_25_22/0.5)_30%,rgb(29_25_22/0.88)_68%,var(--color-table))]"
      />
      <div className="mx-auto w-full max-w-6xl px-4 pb-7 pt-24 md:px-6 md:pb-12">
        <p className="mb-3 text-sm font-semibold text-brass-light">{t.siteName}</p>
        <h1 className="max-w-3xl font-display text-[2.75rem] font-medium leading-[1.02] tracking-tight text-balance md:text-8xl">
          {t.menuTitle}
        </h1>
        <ul className="mt-5 flex flex-wrap gap-x-5 gap-y-1 border-t border-paper/25 pt-4 text-[0.95rem] tabular-nums text-paper/90 md:text-lg">
          {facts.map((fact) => (
            <li key={fact}>{fact}</li>
          ))}
        </ul>
      </div>
    </header>
  );
}
