"use server";

import { refresh } from "next/cache";
import { z } from "zod";
import type { Prisma } from "@/generated/prisma/client";
import { describeChanges, diffFields } from "@/server/audit/describe";
import { recordAudit } from "@/server/audit/log";
import { requireRole, requireUser } from "@/server/auth/session";
import { db } from "@/server/db";
import { MAX_UPLOAD_BYTES, MediaError, processImage } from "@/server/media/process";
import { newStorageKey, removeAsset, writeVariants } from "@/server/media/storage";
import { idSchema, text, type FormState } from "@/server/menu/schemas";

const altSchema = z.object({
  altVi: z.string().trim().max(200, "Tối đa 200 ký tự"),
  altEn: z
    .string()
    .trim()
    .max(200, "Tối đa 200 ký tự")
    .transform((v) => v || null),
});

/** Tên file gốc chỉ để hiển thị: bỏ đường dẫn, ký tự điều khiển, cắt ngắn. */
function cleanFileName(name: string): string {
  const base = name.split(/[\\/]/).pop() ?? "anh";
  return base.replace(/[\u0000-\u001f\u007f]/g, "").slice(0, 120) || "anh";
}

/** Tải 1 ảnh lên: kiểm tra → nén WebP 3 cỡ → lưu đĩa → ghi DB + nhật ký. ADMIN + EDITOR. */
export async function uploadMedia(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await requireUser();
  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0) {
    return { status: "error", fieldErrors: { file: "Chọn một ảnh để tải lên." } };
  }
  if (file.size > MAX_UPLOAD_BYTES) {
    return { status: "error", fieldErrors: { file: "Ảnh lớn hơn 10MB. Hãy chọn ảnh nhỏ hơn." } };
  }
  const alt = altSchema.safeParse({ altVi: text(formData, "altVi"), altEn: text(formData, "altEn") });
  if (!alt.success) {
    return { status: "error", fieldErrors: { altVi: alt.error.issues[0]?.message } };
  }

  let processed;
  try {
    processed = await processImage(Buffer.from(await file.arrayBuffer()));
  } catch (error) {
    if (error instanceof MediaError) return { status: "error", fieldErrors: { file: error.message } };
    throw error;
  }

  const storageKey = newStorageKey();
  const originalName = cleanFileName(file.name);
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
          altVi: alt.data.altVi,
          altEn: alt.data.altEn,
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

  refresh();
  return { status: "success", message: `Đã tải lên "${originalName}".` };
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
  refresh();
  return { status: "success", message: "Đã lưu chú thích." };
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
      _count: { select: { menuItems: true, heroFor: true, storyFor: true, postCovers: true } },
    },
  });
  if (!asset) return { status: "error", message: "Ảnh này không còn tồn tại." };
  if (asset._count.postCovers > 0) {
    return {
      status: "error",
      message: `Ảnh đang làm ảnh bìa của ${asset._count.postCovers} bài viết. Hãy đổi ảnh bìa các bài đó trước.`,
    };
  }
  if (asset._count.heroFor + asset._count.storyFor > 0) {
    return {
      status: "error",
      message: "Ảnh đang dùng trên trang chủ / trang Giới thiệu. Hãy đổi ảnh ở Cấu hình → Nội dung website trước.",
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
