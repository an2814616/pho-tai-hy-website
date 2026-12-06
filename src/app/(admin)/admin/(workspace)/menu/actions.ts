"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { Prisma } from "@/generated/prisma/client";
import { formatPrice } from "@/lib/i18n";
import { describeChanges, diffFields } from "@/server/audit/describe";
import { recordAudit } from "@/server/audit/log";
import { requireRole, requireUser } from "@/server/auth/session";
import { db } from "@/server/db";
import { moveInOrder, ORDER_STEP } from "@/server/menu/ordering";
import { refreshPublicContent } from "@/server/public-cache";
import {
  categorySchema,
  directionSchema,
  fieldErrorsOf,
  idSchema,
  menuItemSchema,
  readCategoryForm,
  readMenuItemForm,
  text,
  type FormState,
} from "@/server/menu/schemas";

const MENU_PATH = "/admin/menu";
const SLUG_TAKEN = "Đường dẫn này đã được dùng, hãy chọn đường dẫn khác.";
const DIRECTION_LABEL = { up: "lên", down: "xuống" } as const;

function isUniqueViolation(error: unknown): boolean {
  return error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002";
}

const CATEGORY_FIELDS = { id: true, nameVi: true, nameEn: true, slug: true, isActive: true, layout: true } as const;
const ITEM_FIELDS = {
  id: true,
  nameVi: true,
  nameEn: true,
  slug: true,
  descriptionVi: true,
  descriptionEn: true,
  price: true,
  priceMax: true,
  categoryId: true,
  imageId: true,
  isActive: true,
  isAvailable: true,
  isFeatured: true,
} as const;

async function categoryNames(): Promise<Record<string, string>> {
  const rows = await db.menuCategory.findMany({ select: { id: true, nameVi: true } });
  return Object.fromEntries(rows.map((row) => [row.id, row.nameVi]));
}

/* ───────────── Danh mục ───────────── */

/** Thêm (không có `id`) hoặc sửa danh mục. ADMIN + EDITOR. */
export async function saveCategory(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await requireUser();
  const raw = readCategoryForm(formData);
  const parsed = categorySchema.safeParse(raw);
  if (!parsed.success) {
    return { status: "error", fieldErrors: fieldErrorsOf(parsed.error), values: raw };
  }
  const data = parsed.data;

  const idRaw = text(formData, "id");
  try {
    if (idRaw) {
      const id = idSchema.parse(idRaw);
      const before = await db.menuCategory.findUnique({ where: { id }, select: CATEGORY_FIELDS });
      if (!before) return { status: "error", message: "Danh mục này không còn tồn tại." };
      const changes = diffFields(before, data);
      if (Object.keys(changes).length > 0) {
        await db.$transaction(async (tx) => {
          await tx.menuCategory.update({ where: { id }, data });
          await recordAudit(
            user,
            {
              action: "UPDATE",
              entityType: "MenuCategory",
              entityId: id,
              summary: `Sửa danh mục ${before.nameVi}: ${describeChanges(changes)}`,
              changes: changes as Prisma.InputJsonValue,
            },
            tx,
          );
        });
      }
    } else {
      await db.$transaction(async (tx) => {
        const last = await tx.menuCategory.aggregate({ _max: { displayOrder: true } });
        const created = await tx.menuCategory.create({
          data: { ...data, displayOrder: (last._max.displayOrder ?? 0) + ORDER_STEP },
          select: CATEGORY_FIELDS,
        });
        await recordAudit(
          user,
          {
            action: "CREATE",
            entityType: "MenuCategory",
            entityId: created.id,
            summary: `Thêm danh mục ${created.nameVi}`,
            changes: created,
          },
          tx,
        );
      });
    }
  } catch (error) {
    if (isUniqueViolation(error)) {
      return { status: "error", fieldErrors: { slug: SLUG_TAKEN }, values: raw };
    }
    throw error;
  }
  refreshPublicContent();
  redirect(MENU_PATH);
}

/** Xoá danh mục: chỉ ADMIN, chỉ khi không còn món. */
export async function deleteCategory(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await requireRole("ADMIN");
  const id = idSchema.parse(text(formData, "id"));

  const itemCount = await db.menuItem.count({ where: { categoryId: id } });
  if (itemCount > 0) {
    return {
      status: "error",
      message: `Danh mục còn ${itemCount} món. Hãy chuyển hoặc xoá các món trước, hoặc chọn "Ẩn" danh mục.`,
    };
  }
  await db.$transaction(async (tx) => {
    const deleted = await tx.menuCategory.delete({ where: { id }, select: CATEGORY_FIELDS });
    await recordAudit(
      user,
      {
        action: "DELETE",
        entityType: "MenuCategory",
        entityId: id,
        summary: `Xoá danh mục ${deleted.nameVi}`,
        changes: deleted,
      },
      tx,
    );
  });
  refreshPublicContent();
  redirect(MENU_PATH);
}

/** Đổi thứ tự danh mục (▲▼). ADMIN + EDITOR. */
export async function moveCategory(id: string, direction: string): Promise<void> {
  const user = await requireUser();
  const safeId = idSchema.parse(id);
  const dir = directionSchema.parse(direction);

  const siblings = await db.menuCategory.findMany({
    orderBy: [{ displayOrder: "asc" }, { nameVi: "asc" }],
    select: { id: true, nameVi: true },
  });
  const order = moveInOrder(siblings.map((s) => s.id), safeId, dir);
  if (!order) return;
  const name = siblings.find((s) => s.id === safeId)?.nameVi ?? safeId;

  await db.$transaction(async (tx) => {
    for (const [index, categoryId] of order.entries()) {
      await tx.menuCategory.update({
        where: { id: categoryId },
        data: { displayOrder: (index + 1) * ORDER_STEP },
      });
    }
    await recordAudit(
      user,
      {
        action: "REORDER",
        entityType: "MenuCategory",
        entityId: safeId,
        summary: `Đưa danh mục ${name} ${DIRECTION_LABEL[dir]}`,
      },
      tx,
    );
  });
  refreshPublicContent();
  refresh();
}

/* ───────────── Món ───────────── */

async function nextItemOrder(tx: Prisma.TransactionClient, categoryId: string): Promise<number> {
  const last = await tx.menuItem.aggregate({
    where: { categoryId },
    _max: { displayOrder: true },
  });
  return (last._max.displayOrder ?? 0) + ORDER_STEP;
}

/** Thêm (không có `id`) hoặc sửa món. ADMIN + EDITOR. Đổi danh mục → đưa món xuống cuối danh mục mới. */
export async function saveMenuItem(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await requireUser();
  const raw = readMenuItemForm(formData);
  const parsed = menuItemSchema.safeParse(raw);
  if (!parsed.success) {
    return { status: "error", fieldErrors: fieldErrorsOf(parsed.error), values: raw };
  }
  const data = parsed.data;

  const category = await db.menuCategory.findUnique({ where: { id: data.categoryId }, select: { id: true } });
  if (!category) {
    return { status: "error", fieldErrors: { categoryId: "Danh mục không tồn tại" }, values: raw };
  }
  if (data.imageId) {
    const image = await db.mediaAsset.findUnique({ where: { id: data.imageId }, select: { id: true } });
    if (!image) return { status: "error", fieldErrors: { imageId: "Ảnh không còn tồn tại" }, values: raw };
  }

  const idRaw = text(formData, "id");
  try {
    if (idRaw) {
      const id = idSchema.parse(idRaw);
      const before = await db.menuItem.findUnique({ where: { id }, select: ITEM_FIELDS });
      if (!before) return { status: "error", message: "Món này không còn tồn tại." };
      const changes = diffFields(before, data);
      if (Object.keys(changes).length > 0) {
        const names = changes.categoryId ? await categoryNames() : {};
        await db.$transaction(async (tx) => {
          const moved = before.categoryId !== data.categoryId;
          await tx.menuItem.update({
            where: { id },
            data: { ...data, ...(moved ? { displayOrder: await nextItemOrder(tx, data.categoryId) } : {}) },
          });
          await recordAudit(
            user,
            {
              action: "UPDATE",
              entityType: "MenuItem",
              entityId: id,
              summary: `Sửa món ${before.nameVi}: ${describeChanges(changes, names)}`,
              changes: changes as Prisma.InputJsonValue,
            },
            tx,
          );
        });
      }
    } else {
      await db.$transaction(async (tx) => {
        const created = await tx.menuItem.create({
          data: { ...data, displayOrder: await nextItemOrder(tx, data.categoryId) },
          select: ITEM_FIELDS,
        });
        await recordAudit(
          user,
          {
            action: "CREATE",
            entityType: "MenuItem",
            entityId: created.id,
            summary: `Thêm món ${created.nameVi} – ${formatPrice(created.price, "vi")}`,
            changes: created,
          },
          tx,
        );
      });
    }
  } catch (error) {
    if (isUniqueViolation(error)) {
      return { status: "error", fieldErrors: { slug: SLUG_TAKEN }, values: raw };
    }
    throw error;
  }
  refreshPublicContent();
  redirect(MENU_PATH);
}

/** Xoá món: chỉ ADMIN. Nhật ký giữ lại toàn bộ bản ghi cũ. */
export async function deleteMenuItem(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await requireRole("ADMIN");
  const id = idSchema.parse(text(formData, "id"));

  await db.$transaction(async (tx) => {
    const before = await tx.menuItem.findUnique({ where: { id }, select: ITEM_FIELDS });
    if (!before) return;
    await tx.menuItem.delete({ where: { id } });
    await recordAudit(
      user,
      {
        action: "DELETE",
        entityType: "MenuItem",
        entityId: id,
        summary: `Xoá món ${before.nameVi}`,
        changes: before,
      },
      tx,
    );
  });
  refreshPublicContent();
  redirect(MENU_PATH);
}

/** Đổi thứ tự món trong cùng danh mục (▲▼). ADMIN + EDITOR. */
export async function moveMenuItem(id: string, direction: string): Promise<void> {
  const user = await requireUser();
  const safeId = idSchema.parse(id);
  const dir = directionSchema.parse(direction);

  const item = await db.menuItem.findUnique({
    where: { id: safeId },
    select: { categoryId: true, nameVi: true },
  });
  if (!item) return;
  const siblings = await db.menuItem.findMany({
    where: { categoryId: item.categoryId },
    orderBy: [{ displayOrder: "asc" }, { nameVi: "asc" }],
    select: { id: true },
  });
  const order = moveInOrder(siblings.map((s) => s.id), safeId, dir);
  if (!order) return;

  await db.$transaction(async (tx) => {
    for (const [index, itemId] of order.entries()) {
      await tx.menuItem.update({ where: { id: itemId }, data: { displayOrder: (index + 1) * ORDER_STEP } });
    }
    await recordAudit(
      user,
      {
        action: "REORDER",
        entityType: "MenuItem",
        entityId: safeId,
        summary: `Đưa món ${item.nameVi} ${DIRECTION_LABEL[dir]}`,
      },
      tx,
    );
  });
  refreshPublicContent();
  refresh();
}

const flagSchema = z.enum(["isActive", "isAvailable", "isFeatured"]);
const FLAG_SUMMARY = {
  isActive: { true: "hiện lại trên website", false: "ẩn khỏi website" },
  isAvailable: { true: "còn món", false: "hết món" },
  isFeatured: { true: "đánh dấu ★ nổi bật", false: "bỏ ★ nổi bật" },
} as const;

/** Bật/tắt nhanh: hiện trên web / còn món / nổi bật. Truyền giá trị mới để bấm lặp không bị đảo ngược. */
export async function setMenuItemFlag(id: string, flag: string, value: boolean): Promise<void> {
  const user = await requireUser();
  const safeId = idSchema.parse(id);
  const field = flagSchema.parse(flag);
  const next = z.boolean().parse(value);

  const before = await db.menuItem.findUnique({ where: { id: safeId }, select: ITEM_FIELDS });
  if (!before || before[field] === next) {
    refresh();
    return; // không đổi gì → không ghi nhật ký
  }

  await db.$transaction(async (tx) => {
    await tx.menuItem.update({ where: { id: safeId }, data: { [field]: next } });
    await recordAudit(
      user,
      {
        action: "UPDATE",
        entityType: "MenuItem",
        entityId: safeId,
        summary: `${before.nameVi}: ${FLAG_SUMMARY[field][String(next) as "true" | "false"]}`,
        changes: { [field]: { from: before[field], to: next } },
      },
      tx,
    );
  });
  refreshPublicContent();
  refresh();
}
