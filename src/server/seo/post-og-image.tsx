import { ImageResponse } from "next/og";
import { pick, ui, type Lang } from "@/lib/i18n";
import { metaText } from "@/lib/post-body";
import { getPublicPost } from "@/server/dal/posts";
import { OG_PHOTO, photoDataUrl } from "./item-og-image";
import { OG_SIZE, renderOgImage } from "./og-image";

/** Ảnh chia sẻ của bài viết: ảnh bìa bên trái, tiêu đề + tên quán bên phải. Không có bài / ảnh bìa → ảnh mặc định. */
export async function renderPostOgImage(slug: string, lang: Lang) {
  const post = await getPublicPost(slug);
  const photo = post?.coverImage ? await photoDataUrl(post.coverImage.storageKey, post.coverImage.widths) : null;
  if (!post || !photo) return renderOgImage(lang);

  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", background: "#f7f2ea" }}>
        {/* eslint-disable-next-line @next/next/no-img-element -- next/og chỉ vẽ được <img> */}
        <img src={photo} width={OG_PHOTO.width} height={OG_PHOTO.height} alt="" style={{ objectFit: "cover" }} />
        <div style={{ flex: 1, display: "flex", flexDirection: "column", justifyContent: "space-between", padding: "64px 56px" }}>
          <div style={{ display: "flex", fontSize: 50, fontWeight: 700, color: "#1d1916", lineHeight: 1.2 }}>
            {metaText(pick(post.titleVi, post.titleEn, lang), 90)}
          </div>
          <div style={{ display: "flex", fontSize: 36, fontWeight: 700, color: "#8e1f16" }}>{ui[lang].siteName}</div>
        </div>
      </div>
    ),
    OG_SIZE,
  );
}
