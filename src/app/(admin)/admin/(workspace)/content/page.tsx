import type { Metadata } from "next";
import Link from "next/link";
import { formatShopDateTime, formatShopDay, shopNow } from "@/lib/hours";
import { mediaUrl } from "@/lib/media";
import { getAdminPosts } from "@/server/dal/admin-posts";
import { DISPLAY_STATUS_LABEL, displayStatus, POST_TYPE_LABEL, type PostDisplayStatus } from "@/server/posts/schemas";

/** Trang CMS đọc DB + phiên lúc request: cho phép chặn chờ khi chuyển trang. */
export const instant = false;

export const metadata: Metadata = { title: "Bài viết & khuyến mãi" };

const STATUS_CLASS: Record<PostDisplayStatus, string> = {
  DRAFT: "bg-stone-200 text-stone-700",
  SCHEDULED: "bg-sky-100 text-sky-800",
  PUBLISHED: "bg-emerald-100 text-emerald-800",
  ENDED: "bg-amber-100 text-amber-800",
};

const FILTERS = [
  { value: undefined, label: "Tất cả" },
  { value: "NEWS", label: "Tin tức" },
  { value: "PROMOTION", label: "Khuyến mãi" },
] as const;

export default async function ContentPage({ searchParams }: PageProps<"/admin/content">) {
  const { type: rawType } = await searchParams;
  const type = rawType === "NEWS" || rawType === "PROMOTION" ? rawType : undefined;
  const posts = await getAdminPosts(type);
  const now = new Date();
  const today = shopNow(now).date;

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold text-stone-900">Bài viết &amp; khuyến mãi</h1>
        <div className="flex gap-2">
          <Link href="/admin/content/new" className="rounded-lg bg-red-700 px-4 py-2 text-sm font-medium text-white hover:bg-red-800">
            + Viết tin
          </Link>
          <Link href="/admin/content/new?type=PROMOTION" className="rounded-lg border border-stone-300 bg-white px-4 py-2 text-sm font-medium text-stone-800 hover:bg-stone-50">
            + Thêm khuyến mãi
          </Link>
        </div>
      </div>

      <nav aria-label="Lọc theo loại" className="mb-4 flex gap-2 text-sm">
        {FILTERS.map((f) => {
          const active = f.value === type;
          return (
            <Link
              key={f.label}
              href={f.value ? `/admin/content?type=${f.value}` : "/admin/content"}
              aria-current={active ? "page" : undefined}
              className={`rounded-full px-3 py-1 ${active ? "bg-stone-900 text-white" : "bg-white text-stone-700 ring-1 ring-stone-200 hover:bg-stone-100"}`}
            >
              {f.label}
            </Link>
          );
        })}
      </nav>

      {posts.length === 0 ? (
        <p className="rounded-xl border border-dashed border-stone-300 bg-white p-8 text-center text-stone-500">
          Chưa có bài nào. Bấm &ldquo;Viết tin&rdquo; hoặc &ldquo;Thêm khuyến mãi&rdquo; để bắt đầu.
        </p>
      ) : (
        <ul className="divide-y divide-stone-100 rounded-xl border border-stone-200 bg-white">
          {posts.map((post) => {
            const status = displayStatus(post, now, today);
            return (
              <li key={post.id} data-post-row="true" className="flex items-center gap-4 p-3">
                <div className="h-14 w-20 shrink-0 overflow-hidden rounded bg-stone-100">
                  {post.coverImage && (
                    // eslint-disable-next-line @next/next/no-img-element -- ảnh nhỏ 400px đã nén sẵn
                    <img src={mediaUrl(post.coverImage.storageKey, post.coverImage.widths[0])} alt="" className="h-full w-full object-cover" />
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <Link href={`/admin/content/${post.id}`} className="font-medium text-stone-900 hover:text-red-700 hover:underline">
                    {post.titleVi}
                  </Link>
                  <p className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-stone-500">
                    <span className={`rounded-full px-2 py-0.5 font-semibold ${STATUS_CLASS[status]}`} data-status={status}>
                      {DISPLAY_STATUS_LABEL[status]}
                    </span>
                    <span>{POST_TYPE_LABEL[post.type]}</span>
                    {post.publishedAt && <span>· {status === "SCHEDULED" ? "Đăng lúc" : "Đăng"} {formatShopDateTime(post.publishedAt, "vi")}</span>}
                    {post.type === "PROMOTION" && post.promoEndsOn && (
                      <span>
                        · KM {post.promoStartsOn ? `${formatShopDay(post.promoStartsOn, "vi")} – ` : "đến "}
                        {formatShopDay(post.promoEndsOn, "vi")}
                      </span>
                    )}
                    {post.author && <span>· {post.author.name}</span>}
                  </p>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
