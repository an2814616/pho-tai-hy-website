"use server";

import { refresh } from "next/cache";
import { z } from "zod";
import type { Prisma } from "@/generated/prisma/client";
import { describeChanges, diffFields } from "@/server/audit/describe";
import { recordAudit } from "@/server/audit/log";
import { requireRole, requireUser } from "@/server/auth/session";
import { db } from "@/server/db";
import type { UploadResult } from "@/lib/media-upload";
import { makeVariants, MAX_UPLOAD_BYTES, MediaError, prepareImage } from "@/server/media/process";
import { newStorageKey, removeAsset, writeVariants } from "@/server/media/storage";
import { idSchema, text, type FormState } from "@/server/menu/schemas";
import { refreshPublicContent } from "@/server/public-cache";

const altSchema = z.object({
  altVi: z.string().trim().max(200, "Tối đa 200 ký tự"),
  altEn: z
    .string()
    .trim()
    .max(200, "Tối đa 200 ký tự")
    .transform((v) => v || null),
});

/**
 * Tên gốc để hiển thị + nhận ra ảnh trùng: giữ đường dẫn thư mục (vd. `hinh mon an/1.jpg`) để phân biệt các
 * file cùng tên ở thư mục khác nhau; bỏ ký tự điều khiển, `.`/`..`; chuẩn hoá Unicode NFC (macOS gửi NFD);
 * dài quá 120 ký tự thì giữ phần cuối (tên file).
 */
function cleanOriginalName(raw: string): string {
  const name = raw
    .normalize("NFC")
    .replace(/[\u0000-\u001f\u007f]/g, "")
    .split(/[\\/]+/)
    .map((part) => part.trim())
    .filter((part) => part && part !== "." && part !== "..")
    .join("/");
  if (!name) return "anh";
  return name.length > 120 ? `…${name.slice(-119)}` : name;
}

/**
 * Tải 1 ảnh lên (BulkUploader gọi lần lượt từng ảnh): kiểm tra → bỏ qua nếu trùng → nén WebP 3 cỡ → lưu đĩa →
 * ghi DB + nhật ký. Trả kết quả, KHÔNG tải lại trang – client tự `router.refresh()` một lần khi xong cả lô.
 * Trùng = cùng tên gốc (kèm thư mục) và cùng kích thước sau xử lý. ADMIN + EDITOR.
 */
export async function uploadMediaItem(formData: FormData): Promise<UploadResult> {
  const user = await requireUser();
  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0) {
    return { status: "error", message: "Không nhận được file ảnh." };
  }
  if (file.size > MAX_UPLOAD_BYTES) {
    return { status: "error", message: "Ảnh vẫn lớn hơn 10MB sau khi nén." };
  }
  const originalName = cleanOriginalName(text(formData, "path") || file.name);

  let prepared;
  try {
    prepared = await prepareImage(Buffer.from(await file.arrayBuffer()));
  } catch (error) {
    if (error instanceof MediaError) return { status: "error", message: error.message };
    throw error;
  }

  const existing = await db.mediaAsset.findFirst({
    where: { originalName, width: prepared.width, height: prepared.height },
    select: { id: true },
  });
  if (existing) return { status: "duplicate", message: "Đã có trong thư viện – bỏ qua." };

  const processed = await makeVariants(prepared);
  const storageKey = newStorageKey();
  await writeVariants(storageKey, processed.variants);
  try {
    await db.$transaction(async (tx) => {
      const created = await tx.mediaAsset.create({
        data: {
          storageKey,
          originalName,
          width: processed.width,
          height: processed.height,
          widths: processed.variants.map((v) => v.width),
          sizeBytes: processed.variants.reduce((sum, v) => sum + v.data.byteLength, 0),
          uploadedById: user.id,
        },
        select: { id: true, originalName: true, width: true, height: true, sizeBytes: true },
      });
      await recordAudit(
        user,
        {
          action: "CREATE",
          entityType: "MediaAsset",
          entityId: created.id,
          summary: `Tải ảnh lên: ${created.originalName} (${created.width}×${created.height})`,
          changes: created,
        },
        tx,
      );
    });
  } catch (error) {
    await removeAsset(storageKey); // DB lỗi → không để file mồ côi
    throw error;
  }

  return { status: "uploaded", message: `Đã tải lên (${processed.width}×${processed.height}).` };
}

/** Sửa chú thích ảnh (alt) vi/en. ADMIN + EDITOR. */
export async function updateMediaAlt(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await requireUser();
  const id = idSchema.parse(text(formData, "id"));
  const raw = { altVi: text(formData, "altVi"), altEn: text(formData, "altEn") };
  const parsed = altSchema.safeParse(raw);
  if (!parsed.success) {
    return { status: "error", message: parsed.error.issues[0]?.message, values: raw };
  }

  const before = await db.mediaAsset.findUnique({
    where: { id },
    select: { originalName: true, altVi: true, altEn: true },
  });
  if (!before) return { status: "error", message: "Ảnh này không còn tồn tại." };
  const changes = diffFields({ altVi: before.altVi, altEn: before.altEn }, parsed.data);
  if (Object.keys(changes).length === 0) return { status: "success", message: "Không có thay đổi." };

  await db.$transaction(async (tx) => {
    await tx.mediaAsset.update({ where: { id }, data: parsed.data });
    await recordAudit(
      user,
      {
        action: "UPDATE",
        entityType: "MediaAsset",
        entityId: id,
        summary: `Sửa ảnh ${before.originalName}: ${describeChanges(changes)}`,
        changes: changes as Prisma.InputJsonValue,
      },
      tx,
    );
  });
  refreshPublicContent(); // chú thích ảnh hiện trên trang công khai
  refresh();
  return { status: "success", message: "Đã lưu chú thích." };
}

/** Ảnh đang nằm ở các mục nội dung trang (không tính món / bài viết). */
function siteUses(c: { heroFor: number; storyFor: number; pageBanners: number; heroSlides: number; bowlFor: number; behindMoments: number }) {
  return c.heroFor + c.storyFor + c.pageBanners + c.heroSlides + c.bowlFor + c.behindMoments;
}

/** Xoá ảnh: chỉ ADMIN, chỉ khi không món nào đang dùng. */
export async function deleteMedia(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await requireRole("ADMIN");
  const id = idSchema.parse(text(formData, "id"));

  const asset = await db.mediaAsset.findUnique({
    where: { id },
    select: {
      id: true,
      storageKey: true,
      originalName: true,
      width: true,
      height: true,
      _count: { select: { menuItems: true, heroFor: true, storyFor: true, pageBanners: true, heroSlides: true, postCovers: true, bowlFor: true, behindMoments: true } },
    },
  });
  if (!asset) return { status: "error", message: "Ảnh này không còn tồn tại." };
  if (asset._count.postCovers > 0) {
    return {
      status: "error",
      message: `Ảnh đang làm ảnh bìa của ${asset._count.postCovers} bài viết. Hãy đổi ảnh bìa các bài đó trước.`,
    };
  }
  if (siteUses(asset._count) > 0) {
    return {
      status: "error",
      message:
        "Ảnh đang dùng trên website (trang chủ, câu chuyện, ảnh đầu trang, tô phở hoặc khoảnh khắc). Hãy đổi ảnh ở mục Trang chủ / Nội dung website trước.",
    };
  }
  if (asset._count.menuItems > 0) {
    return {
      status: "error",
      message: `Ảnh đang được ${asset._count.menuItems} món sử dụng. Hãy đổi ảnh của các món đó trước.`,
    };
  }

  await db.$transaction(async (tx) => {
    await tx.mediaAsset.delete({ where: { id } });
    await recordAudit(
      user,
      {
        action: "DELETE",
        entityType: "MediaAsset",
        entityId: id,
        summary: `Xoá ảnh ${asset.originalName}`,
        changes: { originalName: asset.originalName, width: asset.width, height: asset.height },
      },
      tx,
    );
  });
  await removeAsset(asset.storageKey);
  refresh();
  return { status: "success", message: `Đã xoá ảnh "${asset.originalName}".` };
}
