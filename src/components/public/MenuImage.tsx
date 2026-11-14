import { mediaDefaultSrc, mediaSrcSet, type MediaImage } from "@/lib/media";
import { pick, ui, type Lang } from "@/lib/i18n";

/**
 * Ảnh món (khung 4:3). Có ảnh → <img srcset> để trình duyệt tự chọn cỡ 400/800/1600;
 * chưa có ảnh → khung "Chưa có ảnh".
 */
export function MenuImage({
  image,
  fallbackAlt,
  lang,
  sizes,
  priority = false,
  aspectClass = "aspect-[4/3]",
  className = "",
}: {
  image: MediaImage | null;
  fallbackAlt: string;
  lang: Lang;
  sizes: string;
  priority?: boolean;
  /** Tỉ lệ khung (mặc định 4:3). Thực đơn trên điện thoại dùng ảnh nhỏ vuông: `aspect-square md:aspect-[4/3]`. */
  aspectClass?: string;
  className?: string;
}) {
  if (!image) {
    return (
      <div
        className={`flex ${aspectClass} items-center justify-center bg-paper-deep font-display text-lg italic text-ink-soft ${className}`}
      >
        {ui[lang].noImage}
      </div>
    );
  }

  return (
    // eslint-disable-next-line @next/next/no-img-element -- ảnh đã được nén sẵn 3 cỡ bằng sharp, phục vụ qua /media
    <img
      src={mediaDefaultSrc(image)}
      srcSet={mediaSrcSet(image)}
      sizes={sizes}
      alt={pick(image.altVi, image.altEn, lang) || fallbackAlt}
      width={image.width}
      height={image.height}
      loading={priority ? "eager" : "lazy"}
      fetchPriority={priority ? "high" : undefined}
      decoding="async"
      className={`${aspectClass} w-full bg-paper-deep object-cover ${className}`}
    />
  );
}
