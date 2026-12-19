import { pick, ui, type Lang } from "@/lib/i18n";
import { mediaDefaultSrc, mediaSrcSet, mediaUrl } from "@/lib/media";
import type { HeroImage as SpacePhoto } from "@/server/dal/site";
import { SpaceShowcase } from "./SpaceShowcase";

/** Không gian quán (trang chủ, Giới thiệu): dãy ảnh tự chạy. Ảnh chọn trong CMS; chưa có ảnh → ẩn cả phần. */
export function SpaceGallery({ lang, photos }: { lang: Lang; photos: SpacePhoto[] }) {
  if (photos.length === 0) return null;
  const t = ui[lang];
  return (
    <SpaceShowcase
      id="space-title"
      labels={{
        title: t.campusPhotos,
        kicker: t.spaceKicker,
        prev: t.prevPhoto,
        next: t.nextPhoto,
        pause: t.pausePhotos,
        play: t.playPhotos,
        photo: t.photo,
      }}
      slides={photos.map((image) => {
        const caption = image.captionVi ? pick(image.captionVi, image.captionEn, lang) : null;
        return {
          src: mediaDefaultSrc(image),
          srcSet: mediaSrcSet(image),
          thumb: mediaUrl(image.storageKey, Math.min(...image.widths)),
          alt: caption || pick(image.altVi, image.altEn, lang) || t.campusPhotos,
          width: image.width,
          height: image.height,
          caption,
        };
      })}
    />
  );
}
