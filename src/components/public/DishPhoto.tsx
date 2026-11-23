import type { MediaImage } from "@/lib/media";
import type { Lang } from "@/lib/i18n";
import { BowlMotif } from "./icons";
import { MenuImage } from "./MenuImage";

/**
 * Ảnh món cho thực đơn Trưng bày (thẻ nổi bật, bảng thông số). Chưa có ảnh → hình tô phở nét đồng thau trên nền
 * giấy (không hiện chữ "Chưa có ảnh" – khách không cần biết quán chưa chụp). Dùng được ở cả server và client.
 */
export function DishPhoto({
  image,
  name,
  lang,
  sizes,
  priority = false,
  aspectClass = "aspect-[4/3]",
  className = "",
}: {
  image: MediaImage | null;
  name: string;
  lang: Lang;
  sizes: string;
  priority?: boolean;
  aspectClass?: string;
  className?: string;
}) {
  if (image) {
    return (
      <MenuImage
        image={image}
        fallbackAlt={name}
        lang={lang}
        sizes={sizes}
        priority={priority}
        aspectClass={aspectClass}
        className={className}
      />
    );
  }
  return (
    <div
      role="img"
      aria-label={name}
      className={`flex ${aspectClass} w-full items-center justify-center bg-paper-deep bg-[radial-gradient(circle_at_50%_45%,var(--color-paper)_0,var(--color-paper-deep)_70%)] ${className}`}
    >
      <BowlMotif aria-hidden="true" className="h-1/2 w-auto text-brass/70" />
    </div>
  );
}
