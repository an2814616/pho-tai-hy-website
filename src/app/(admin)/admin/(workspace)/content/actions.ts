"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { Prisma } from "@/generated/prisma/client";
import type { FormState } from "@/lib/form-state";
import { describeChanges, diffFields } from "@/server/audit/describe";
import { recordAudit } from "@/server/audit/log";
import { requireRole, requireUser } from "@/server/auth/session";
import { db } from "@/server/db";
import { POST_FIELDS } from "@/server/dal/admin-posts";
import { fieldErrorsOf, idSchema, text } from "@/server/menu/schemas";
import { refreshPublicContent } from "@/server/public-cache";
import { POST_TYPE_LABEL, postSchema, readPostForm } from "@/server/posts/schemas";

const CONTENT_PATH = "/admin/content";
const SLUG_TAKEN = "Đường dẫn này đã được dùng cho bài khác, hãy chọn đường dẫn khác.";

function isUniqueViolation(error: unknown): boolean {
  return error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002";
}

/** @db.Date ↔ "YYYY-MM-DD". */
const toDate = (value: string | null) => (value ? new Date(`${value}T00:00:00Z`) : null);
const fromDate = (value: Date | null) => (value ? value.toISOString().slice(0, 10) : null);

/** Giá trị so sánh / ghi nhật ký (ngày giờ → chuỗi ISO để diff và lưu JSON). */
function snapshot(post: {
  type: string;
  titleVi: string;
  titleEn: string | null;
  slug: string;
  excerptVi: string;
  excerptEn: string | null;
  bodyVi: string;
  bodyEn: string | null;
  coverImageId: string | null;
  status: string;
  publishedAt: Date | null;
  promoStartsOn: Date | null;
  promoEndsOn: Date | null;
}) {
  return {
    type: post.type,
    titleVi: post.titleVi,
    titleEn: post.titleEn,
    slug: post.slug,
    excerptVi: post.excerptVi,
    excerptEn: post.excerptEn,
    bodyVi: post.bodyVi,
    bodyEn: post.bodyEn,
    coverImageId: post.coverImageId,
    status: post.status,
    publishedAt: post.publishedAt?.toISOString() ?? null,
    promoStartsOn: fromDate(post.promoStartsOn),
    promoEndsOn: fromDate(post.promoEndsOn),
  };
}

/** Thêm (không có `id`) hoặc sửa bài. ADMIN + EDITOR. Nút "Lưu nháp" / "Đăng" quyết định trạng thái. */
export async function savePost(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await requireUser();
  const raw = readPostForm(formData);
  const parsed = postSchema.safeParse(raw);
  if (!parsed.success) {
    return { status: "error", message: "Kiểm tra lại các ô báo lỗi.", fieldErrors: fieldErrorsOf(parsed.error), values: raw };
  }
  const input = parsed.data;

  if (input.coverImageId) {
    const exists = await db.mediaAsset.count({ where: { id: input.coverImageId } });
    if (!exists) return { status: "error", fieldErrors: { coverImageId: "Ảnh không còn trong thư viện." }, values: raw };
  }

  const idRaw = text(formData, "id");
  const before = idRaw ? await db.post.findUnique({ where: { id: idSchema.parse(idRaw) }, select: POST_FIELDS }) : null;
  if (idRaw && !before) return { status: "error", message: "Bài này không còn tồn tại." };

  // Đăng: giữ ngày đăng cũ nếu không nhập lại; chưa có thì lấy thời điểm hiện tại. Nháp: bỏ ngày đăng.
  const publishedAt = input.publish ? (input.publishedAt ?? before?.publishedAt ?? new Date()) : null;
  const data = {
    type: input.type,
    titleVi: input.titleVi,
    titleEn: input.titleEn,
    slug: input.slug,
    excerptVi: input.excerptVi,
    excerptEn: input.excerptEn,
    bodyVi: input.bodyVi,
    bodyEn: input.bodyEn,
    coverImageId: input.coverImageId,
    status: input.publish ? ("PUBLISHED" as const) : ("DRAFT" as const),
    publishedAt,
    promoStartsOn: toDate(input.promoStartsOn),
    promoEndsOn: toDate(input.promoEndsOn),
  };
  const label = POST_TYPE_LABEL[data.type].toLowerCase();

  try {
    if (before) {
      const changes = diffFields(snapshot(before), snapshot(data));
      if (Object.keys(changes).length === 0) {
        return { status: "success", message: "Không có gì thay đổi." };
      }
      await db.$transaction(async (tx) => {
        await tx.post.update({ where: { id: before.id }, data });
        await recordAudit(
          user,
          {
            action: "UPDATE",
            entityType: "Post",
            entityId: before.id,
            summary: `Sửa ${label} ${before.titleVi}: ${describeChanges(changes)}`,
            changes: changes as Prisma.InputJsonValue,
          },
          tx,
        );
      });
    } else {
      await db.$transaction(async (tx) => {
        const created = await tx.post.create({ data: { ...data, authorId: user.id }, select: { id: true } });
        await recordAudit(
          user,
          {
            action: "CREATE",
            entityType: "Post",
            entityId: created.id,
            summary: `Thêm ${label} ${data.titleVi} (${data.status === "PUBLISHED" ? "đăng" : "nháp"})`,
            changes: snapshot(data),
          },
          tx,
        );
      });
    }
  } catch (error) {
    if (isUniqueViolation(error)) return { status: "error", fieldErrors: { slug: SLUG_TAKEN }, values: raw };
    throw error;
  }
  refreshPublicContent(); // link bài viết ↔ món nằm trong nội dung có cache
  redirect(CONTENT_PATH);
}

/** Xoá bài: chỉ ADMIN. Muốn gỡ khỏi website thì chuyển về Nháp thay vì xoá. */
export async function deletePost(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await requireRole("ADMIN");
  const parsedId = idSchema.safeParse(text(formData, "id"));
  if (!parsedId.success) return { status: "error", message: "Yêu cầu không hợp lệ." };

  const post = await db.post.findUnique({ where: { id: parsedId.data }, select: POST_FIELDS });
  if (!post) {
    refresh();
    return { status: "error", message: "Bài này đã bị xoá trước đó." };
  }
  await db.$transaction(async (tx) => {
    await tx.post.delete({ where: { id: post.id } });
    await recordAudit(
      user,
      {
        action: "DELETE",
        entityType: "Post",
        entityId: post.id,
        summary: `Xoá ${POST_TYPE_LABEL[post.type].toLowerCase()} ${post.titleVi}`,
        changes: snapshot(post),
      },
      tx,
    );
  });
  refreshPublicContent(); // link bài viết ↔ món nằm trong nội dung có cache
  redirect(CONTENT_PATH);
}
