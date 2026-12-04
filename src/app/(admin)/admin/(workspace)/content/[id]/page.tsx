import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { DeleteForm } from "@/components/admin/DeleteForm";
import { PostForm } from "@/components/admin/posts/PostForm";
import { shopNow, toShopDateTimeInput } from "@/lib/hours";
import { requireUser } from "@/server/auth/session";
import { getMediaOptions } from "@/server/dal/admin-media";
import { getAdminPost } from "@/server/dal/admin-posts";
import { DISPLAY_STATUS_LABEL, displayStatus } from "@/server/posts/schemas";
import { deletePost, savePost } from "../actions";

/** Trang CMS đọc DB + phiên lúc request: cho phép chặn chờ khi chuyển trang. */
export const instant = false;

export const metadata: Metadata = { title: "Sửa bài" };

export default async function EditPostPage({ params }: PageProps<"/admin/content/[id]">) {
  const { id } = await params;
  const [user, post, images] = await Promise.all([requireUser(), getAdminPost(id), getMediaOptions()]);
  if (!post) notFound();

  const now = new Date();
  const status = displayStatus(post, now, shopNow(now).date);
  const day = (value: Date | null) => (value ? value.toISOString().slice(0, 10) : "");

  return (
    <div className="space-y-10">
      <div>
        <div className="mb-6 flex flex-wrap items-baseline justify-between gap-2">
          <h1 className="text-2xl font-bold text-stone-900">
            Sửa bài: {post.titleVi}{" "}
            <span className="align-middle text-sm font-medium text-stone-500">({DISPLAY_STATUS_LABEL[status]})</span>
          </h1>
          {status !== "DRAFT" && status !== "SCHEDULED" && (
            <Link href={`/tin-tuc/${post.slug}`} target="_blank" className="text-sm font-medium text-red-700 hover:underline">
              Xem trên website ↗
            </Link>
          )}
        </div>
        <PostForm
          action={savePost}
          images={images}
          initial={{
            id: post.id,
            type: post.type,
            titleVi: post.titleVi,
            titleEn: post.titleEn ?? "",
            slug: post.slug,
            excerptVi: post.excerptVi,
            excerptEn: post.excerptEn ?? "",
            bodyVi: post.bodyVi,
            bodyEn: post.bodyEn ?? "",
            coverImageId: post.coverImageId ?? "",
            publishedAt: post.publishedAt ? toShopDateTimeInput(post.publishedAt) : "",
            promoStartsOn: day(post.promoStartsOn),
            promoEndsOn: day(post.promoEndsOn),
            isPublished: post.status === "PUBLISHED",
          }}
        />
      </div>

      {user.role === "ADMIN" && (
        <section className="max-w-4xl rounded-xl border border-red-100 bg-white p-4">
          <h2 className="mb-1 font-semibold text-stone-900">Xoá bài</h2>
          <p className="mb-3 text-sm text-stone-600">
            Không thể hoàn tác. Muốn gỡ khỏi website thì bấm &ldquo;Gỡ xuống (chuyển về nháp)&rdquo; thay vì xoá.
          </p>
          <DeleteForm action={deletePost} id={post.id} confirmText={`Xoá bài "${post.titleVi}"? Không thể hoàn tác.`} label="Xoá bài" />
        </section>
      )}
    </div>
  );
}
