import type { Metadata } from "next";
import { PostForm } from "@/components/admin/posts/PostForm";
import { getMediaOptions } from "@/server/dal/admin-media";
import { savePost } from "../actions";

/** Trang CMS đọc DB + phiên lúc request: cho phép chặn chờ khi chuyển trang. */
export const instant = false;

export const metadata: Metadata = { title: "Viết bài" };

export default async function NewPostPage({ searchParams }: PageProps<"/admin/content/new">) {
  const [{ type }, images] = await Promise.all([searchParams, getMediaOptions()]);
  const isPromo = type === "PROMOTION";

  return (
    <div>
      <h1 className="mb-6 text-2xl font-bold text-stone-900">{isPromo ? "Thêm khuyến mãi" : "Viết tin"}</h1>
      <PostForm
        action={savePost}
        images={images}
        initial={{
          type: isPromo ? "PROMOTION" : "NEWS",
          titleVi: "",
          titleEn: "",
          slug: "",
          excerptVi: "",
          excerptEn: "",
          bodyVi: "",
          bodyEn: "",
          coverImageId: "",
          publishedAt: "",
          promoStartsOn: "",
          promoEndsOn: "",
          isPublished: false,
        }}
      />
    </div>
  );
}
