import { requireUser } from "@/server/auth/session";
import { db } from "@/server/db";

export const POST_FIELDS = {
  id: true,
  type: true,
  titleVi: true,
  titleEn: true,
  slug: true,
  excerptVi: true,
  excerptEn: true,
  bodyVi: true,
  bodyEn: true,
  coverImageId: true,
  status: true,
  publishedAt: true,
  promoStartsOn: true,
  promoEndsOn: true,
} as const;

/** Danh sách bài cho CMS: nháp + hẹn giờ lên đầu, rồi mới nhất. ADMIN + EDITOR. */
export async function getAdminPosts(type?: "NEWS" | "PROMOTION") {
  await requireUser();
  return db.post.findMany({
    where: type ? { type } : undefined,
    orderBy: [{ status: "asc" }, { publishedAt: { sort: "desc", nulls: "first" } }, { updatedAt: "desc" }],
    select: {
      id: true,
      type: true,
      titleVi: true,
      slug: true,
      status: true,
      publishedAt: true,
      promoStartsOn: true,
      promoEndsOn: true,
      updatedAt: true,
      author: { select: { name: true } },
      coverImage: { select: { storageKey: true, widths: true } },
    },
  });
}

export async function getAdminPost(id: string) {
  await requireUser();
  return db.post.findUnique({ where: { id }, select: POST_FIELDS });
}

export type AdminPost = NonNullable<Awaited<ReturnType<typeof getAdminPost>>>;
