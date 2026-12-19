import type { ReactNode } from "react";
import { mediaDefaultSrc, mediaSrcSet, PHONE_FULL_WIDTH } from "@/lib/media";
import type { PageBannerPage } from "@/lib/page-banners";
import { getPageBannerImage } from "@/server/dal/site";

/**
 * Đầu trang có ảnh cho các trang "giới thiệu quán" (Thực đơn, Giới thiệu, Liên hệ, Tin tức).
 * Ảnh chọn ở CMS (Nội dung website → Ảnh đầu trang; trống → ảnh lớn trang chủ), giữ nét (ảnh mờ trông như ảnh xấu),
 * phủ tối dần từ trái để tiêu đề chữ kem luôn đọc được kể cả khi ảnh có chữ biển hiệu. Ảnh chỉ để trang trí → alt rỗng.
 * Không có ảnh nào → nền nâu sẫm + hoạ tiết hoa hồi.
 * Mép dưới chuyển dần sang màu "mặt bàn" (`TableSurface` / `.menu-table`) nằm ngay bên dưới.
 * Toàn bộ dữ liệu có cache → nằm sẵn trong khung tĩnh, không cần `<Suspense>`.
 */
export async function PhotoPageHeader({
  page,
  eyebrow,
  title,
  intro,
}: {
  page: PageBannerPage;
  eyebrow: string;
  title: string;
  intro?: ReactNode;
}) {
  const image = await getPageBannerImage(page);

  return (
    <header className={`relative isolate overflow-hidden text-paper ${image ? "bg-ink" : "pattern-anise bg-table"}`}>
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
          className="absolute inset-0 -z-20 h-full w-full object-cover"
        />
      )}
      {/* Hai lớp phủ: tối dần từ trái (giữ tiêu đề dễ đọc) + mép dưới chuyển sang màu mặt bàn. */}
      <div
        aria-hidden="true"
        className="absolute inset-0 -z-10 bg-[linear-gradient(to_right,rgb(29_25_22/0.94),rgb(29_25_22/0.88)_60%,rgb(29_25_22/0.7))] md:bg-[linear-gradient(to_right,rgb(29_25_22/0.94),rgb(29_25_22/0.88)_45%,rgb(29_25_22/0.5)_75%,rgb(29_25_22/0.3))]"
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 -z-10 bg-[linear-gradient(to_bottom,transparent_35%,var(--color-table))]"
      />
      <div className="mx-auto max-w-6xl px-4 pb-8 pt-20 md:px-6 md:pb-14 md:pt-36">
        <p className="mb-3 flex items-center gap-3 text-xs font-semibold uppercase tracking-[0.18em] text-brass-light md:tracking-[0.22em]">
          <span aria-hidden="true" className="h-px w-8 bg-brass-light/70" />
          {eyebrow}
        </p>
        <h1 className="font-display text-[2.6rem] font-medium leading-[1.05] tracking-tight text-balance md:text-7xl">{title}</h1>
        {intro && <p className="mt-4 max-w-2xl text-lg leading-relaxed text-paper/85">{intro}</p>}
      </div>
    </header>
  );
}
