import { getPageBannerImage } from "@/server/dal/site";
import { mediaDefaultSrc, mediaSrcSet } from "@/lib/media";
import { ui, type Lang } from "@/lib/i18n";

/**
 * Đầu trang Thực đơn: ảnh chọn ở CMS (Nội dung website → Trang Thực đơn; trống → ảnh lớn trang chủ) phủ tối, tiêu đề chữ kem.
 * Mép dưới chuyển dần sang màu "mặt bàn" (`.menu-table`) để ảnh liền với phần cuốn thực đơn bên dưới.
 * Ảnh chỉ để trang trí (tiêu đề đã nói nội dung) → alt rỗng. Chưa có ảnh → nền tối + hoạ tiết hoa hồi.
 */
export async function MenuPageHeader({ lang }: { lang: Lang }) {
  const t = ui[lang];
  const image = await getPageBannerImage("menu");

  return (
    <header className={`relative isolate overflow-hidden text-paper ${image ? "bg-ink" : "pattern-anise bg-table"}`}>
      {image && (
        // eslint-disable-next-line @next/next/no-img-element -- ảnh đã nén sẵn nhiều cỡ bằng sharp, phục vụ qua /media
        <img
          src={mediaDefaultSrc(image)}
          srcSet={mediaSrcSet(image)}
          sizes="100vw"
          alt=""
          width={image.width}
          height={image.height}
          fetchPriority="high"
          // Làm mờ nhẹ: chữ biển hiệu trong ảnh không tranh với tiêu đề; scale để mép mờ không lộ viền.
          className="absolute inset-0 -z-20 h-full w-full scale-105 object-cover blur-[2px]"
        />
      )}
      {/* Hai lớp phủ: tối dần từ trái (ảnh quán có chữ biển hiệu – không để đè lên tiêu đề) + chuyển xuống màu mặt bàn. */}
      <div
        aria-hidden="true"
        className="absolute inset-0 -z-10 bg-[linear-gradient(to_right,rgb(29_25_22/0.92),rgb(29_25_22/0.85)_38%,rgb(29_25_22/0.45)_68%,rgb(29_25_22/0.3))]"
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 -z-10 bg-[linear-gradient(to_bottom,transparent_35%,var(--color-table))]"
      />
      <div className="mx-auto max-w-6xl px-4 pb-8 pt-20 md:px-6 md:pb-14 md:pt-36">
        <p className="mb-3 flex items-center gap-3 text-xs font-semibold uppercase tracking-[0.18em] text-brass-light md:tracking-[0.22em]">
          <span aria-hidden="true" className="h-px w-8 bg-brass-light/70" />
          {t.siteName}
        </p>
        <h1 className="font-display text-[2.6rem] font-medium leading-[1.05] tracking-tight md:text-7xl">{t.menu}</h1>
      </div>
    </header>
  );
}
