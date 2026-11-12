"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { Prisma } from "@/generated/prisma/client";
import { requireRole, requireUser } from "@/server/auth/session";
import { db } from "@/server/db";
import { moveInOrder, ORDER_STEP } from "@/server/menu/ordering";
import {
  categorySchema,
  directionSchema,
  fieldErrorsOf,
  idSchema,
  readCategoryForm,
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
