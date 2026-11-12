"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { Prisma } from "@/generated/prisma/client";
import { requireRole, requireUser } from "@/server/auth/session";
import { db } from "@/server/db";
import { moveInOrder, ORDER_STEP } from "@/server/menu/ordering";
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

function isUniqueViolation(error: unknown): boolean {
  return error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002";
}

/* ───────────── Danh mục ───────────── */

/** Thêm (không có `id`) hoặc sửa danh mục. ADMIN + EDITOR. */
export async function saveCategory(_prev: FormState, formData: FormData): Promise<FormState> {
  await requireUser();
  const raw = readCategoryForm(formData);
  const parsed = categorySchema.safeParse(raw);
  if (!parsed.success) {
    return { status: "error", fieldErrors: fieldErrorsOf(parsed.error), values: raw };
  }

  const idRaw = text(formData, "id");
  try {
    if (idRaw) {
      const id = idSchema.parse(idRaw);
      await db.menuCategory.update({ where: { id }, data: parsed.data });
    } else {
      const last = await db.menuCategory.aggregate({ _max: { displayOrder: true } });
      await db.menuCategory.create({
        data: { ...parsed.data, displayOrder: (last._max.displayOrder ?? 0) + ORDER_STEP },
      });
    }
  } catch (error) {
    if (isUniqueViolation(error)) {
      return { status: "error", fieldErrors: { slug: SLUG_TAKEN }, values: raw };
    }
    throw error;
  }
  redirect(MENU_PATH);
}

/** Xoá danh mục: chỉ ADMIN, chỉ khi không còn món. */
export async function deleteCategory(_prev: FormState, formData: FormData): Promise<FormState> {
  await requireRole("ADMIN");
  const id = idSchema.parse(text(formData, "id"));

  const itemCount = await db.menuItem.count({ where: { categoryId: id } });
  if (itemCount > 0) {
    return {
      status: "error",
      message: `Danh mục còn ${itemCount} món. Hãy chuyển hoặc xoá các món trước, hoặc chọn "Ẩn" danh mục.`,
    };
  }
  await db.menuCategory.delete({ where: { id } });
  redirect(MENU_PATH);
}

/** Đổi thứ tự danh mục (▲▼). ADMIN + EDITOR. */
export async function moveCategory(id: string, direction: string): Promise<void> {
  await requireUser();
  const safeId = idSchema.parse(id);
  const dir = directionSchema.parse(direction);

  const siblings = await db.menuCategory.findMany({
    orderBy: [{ displayOrder: "asc" }, { nameVi: "asc" }],
    select: { id: true },
  });
  const order = moveInOrder(siblings.map((s) => s.id), safeId, dir);
  if (!order) return;

  await db.$transaction(
    order.map((categoryId, index) =>
      db.menuCategory.update({
        where: { id: categoryId },
        data: { displayOrder: (index + 1) * ORDER_STEP },
      }),
    ),
  );
  refresh();
}

/* ───────────── Món ───────────── */

async function nextItemOrder(categoryId: string): Promise<number> {
  const last = await db.menuItem.aggregate({
    where: { categoryId },
    _max: { displayOrder: true },
  });
  return (last._max.displayOrder ?? 0) + ORDER_STEP;
}

/** Thêm (không có `id`) hoặc sửa món. ADMIN + EDITOR. Đổi danh mục → đưa món xuống cuối danh mục mới. */
export async function saveMenuItem(_prev: FormState, formData: FormData): Promise<FormState> {
  await requireUser();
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

  const idRaw = text(formData, "id");
  try {
    if (idRaw) {
      const id = idSchema.parse(idRaw);
      const current = await db.menuItem.findUnique({ where: { id }, select: { categoryId: true } });
      if (!current) return { status: "error", message: "Món này không còn tồn tại." };
      const moved = current.categoryId !== data.categoryId;
      await db.menuItem.update({
        where: { id },
        data: { ...data, ...(moved ? { displayOrder: await nextItemOrder(data.categoryId) } : {}) },
      });
    } else {
      await db.menuItem.create({
        data: { ...data, displayOrder: await nextItemOrder(data.categoryId) },
      });
    }
  } catch (error) {
    if (isUniqueViolation(error)) {
      return { status: "error", fieldErrors: { slug: SLUG_TAKEN }, values: raw };
    }
    throw error;
  }
  redirect(MENU_PATH);
}

/** Xoá món: chỉ ADMIN. */
export async function deleteMenuItem(_prev: FormState, formData: FormData): Promise<FormState> {
  await requireRole("ADMIN");
  const id = idSchema.parse(text(formData, "id"));
  await db.menuItem.deleteMany({ where: { id } });
  redirect(MENU_PATH);
}

/** Đổi thứ tự món trong cùng danh mục (▲▼). ADMIN + EDITOR. */
export async function moveMenuItem(id: string, direction: string): Promise<void> {
  await requireUser();
  const safeId = idSchema.parse(id);
  const dir = directionSchema.parse(direction);

  const item = await db.menuItem.findUnique({ where: { id: safeId }, select: { categoryId: true } });
  if (!item) return;
  const siblings = await db.menuItem.findMany({
    where: { categoryId: item.categoryId },
    orderBy: [{ displayOrder: "asc" }, { nameVi: "asc" }],
    select: { id: true },
  });
  const order = moveInOrder(siblings.map((s) => s.id), safeId, dir);
  if (!order) return;

  await db.$transaction(
    order.map((itemId, index) =>
      db.menuItem.update({ where: { id: itemId }, data: { displayOrder: (index + 1) * ORDER_STEP } }),
    ),
  );
  refresh();
}

const flagSchema = z.enum(["isActive", "isAvailable", "isFeatured"]);

/** Bật/tắt nhanh: hiện trên web / còn món / nổi bật. Truyền giá trị mới để bấm lặp không bị đảo ngược. */
export async function setMenuItemFlag(id: string, flag: string, value: boolean): Promise<void> {
  await requireUser();
  const safeId = idSchema.parse(id);
  const field = flagSchema.parse(flag);
  const next = z.boolean().parse(value);

  await db.menuItem.updateMany({ where: { id: safeId }, data: { [field]: next } });
  refresh();
}
