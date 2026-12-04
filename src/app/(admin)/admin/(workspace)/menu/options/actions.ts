"use server";

import { redirect } from "next/navigation";
import { Prisma } from "@/generated/prisma/client";
import { formatPrice } from "@/lib/i18n";
import { recordAudit } from "@/server/audit/log";
import { requireRole, requireUser } from "@/server/auth/session";
import { db } from "@/server/db";
import { ORDER_STEP } from "@/server/menu/ordering";
import { optionGroupErrors, optionGroupSchema, readOptionGroupForm } from "@/server/menu/option-schemas";
import { idSchema, text, type FormState } from "@/server/menu/schemas";
import { refreshPublicContent } from "@/server/public-cache";

const OPTIONS_PATH = "/admin/menu/options";

/** Mô tả ngắn cho nhật ký: "Thêm tái (+15.000đ), Ít hành (0đ, tạm hết)". */
function describeOptions(options: { nameVi: string; price: number; isAvailable: boolean }[]): string {
  return options
    .map((o) => `${o.nameVi} (${o.price > 0 ? `+${formatPrice(o.price, "vi")}` : "0đ"}${o.isAvailable ? "" : ", tạm hết"})`)
    .join(", ");
}

/**
 * Thêm (không có `id`) hoặc sửa nhóm tuỳ chọn (ADR 0004). ADMIN + EDITOR (như sửa thực đơn).
 * Lựa chọn cũ giữ nguyên id khi sửa (giỏ hàng của khách vẫn khớp); lựa chọn bị bỏ khỏi form thì xoá
 * – đơn cũ không ảnh hưởng vì đơn lưu ảnh chụp tên + giá.
 */
export async function saveOptionGroup(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await requireUser();
  const raw = readOptionGroupForm(formData);
  const parsed = optionGroupSchema.safeParse(raw);
  if (!parsed.success) {
    return { status: "error", message: "Kiểm tra lại các ô được đánh dấu.", fieldErrors: optionGroupErrors(parsed.error) };
  }
  const data = parsed.data;

  const categoryIds = [...new Set(data.categoryIds)];
  const found = await db.menuCategory.count({ where: { id: { in: categoryIds } } });
  if (found !== categoryIds.length) {
    return { status: "error", message: "Có danh mục vừa bị xoá. Tải lại trang rồi thử lại." };
  }
  const categoryNames = (
    await db.menuCategory.findMany({ where: { id: { in: categoryIds } }, select: { nameVi: true } })
  ).map((c) => c.nameVi);

  const groupData = { nameVi: data.nameVi, nameEn: data.nameEn, maxSelect: data.maxSelect, isActive: data.isActive };
  const optionRows = data.options.map((o, index) => ({
    id: o.id,
    nameVi: o.nameVi,
    nameEn: o.nameEn,
    price: o.price,
    isAvailable: o.isAvailable,
    displayOrder: (index + 1) * ORDER_STEP,
  }));
  const after = {
    ...groupData,
    categories: categoryNames.join(", ") || "(chưa gắn danh mục)",
    options: describeOptions(optionRows),
  };

  const idRaw = text(formData, "id");
  if (idRaw) {
    const id = idSchema.parse(idRaw);
    const before = await db.menuOptionGroup.findUnique({
      where: { id },
      select: {
        nameVi: true,
        nameEn: true,
        maxSelect: true,
        isActive: true,
        categories: { select: { nameVi: true } },
        options: { orderBy: { displayOrder: "asc" }, select: { id: true, nameVi: true, price: true, isAvailable: true } },
      },
    });
    if (!before) return { status: "error", message: "Nhóm tuỳ chọn này không còn tồn tại." };
    const existing = new Set(before.options.map((o) => o.id));
    if (optionRows.some((o) => o.id && !existing.has(o.id))) {
      return { status: "error", message: "Có lựa chọn vừa bị người khác xoá. Tải lại trang rồi thử lại." };
    }
    const keep = new Set(optionRows.filter((o) => o.id).map((o) => o.id));

    await db.$transaction(async (tx) => {
      await tx.menuOptionGroup.update({
        where: { id },
        data: { ...groupData, categories: { set: categoryIds.map((categoryId) => ({ id: categoryId })) } },
      });
      await tx.menuOption.deleteMany({ where: { groupId: id, id: { notIn: [...keep] } } });
      for (const { id: optionId, ...row } of optionRows) {
        if (optionId) await tx.menuOption.update({ where: { id: optionId }, data: row });
        else await tx.menuOption.create({ data: { ...row, groupId: id } });
      }
      await recordAudit(
        user,
        {
          action: "UPDATE",
          entityType: "MenuOptionGroup",
          entityId: id,
          summary: `Sửa nhóm tuỳ chọn ${before.nameVi}`,
          changes: {
            before: {
              nameVi: before.nameVi,
              nameEn: before.nameEn,
              maxSelect: before.maxSelect,
              isActive: before.isActive,
              categories: before.categories.map((c) => c.nameVi).join(", ") || "(chưa gắn danh mục)",
              options: describeOptions(before.options),
            },
            after,
          } as Prisma.InputJsonValue,
        },
        tx,
      );
    });
  } else {
    await db.$transaction(async (tx) => {
      const last = await tx.menuOptionGroup.aggregate({ _max: { displayOrder: true } });
      const created = await tx.menuOptionGroup.create({
        data: {
          ...groupData,
          displayOrder: (last._max.displayOrder ?? 0) + ORDER_STEP,
          categories: { connect: categoryIds.map((categoryId) => ({ id: categoryId })) },
          options: {
            create: optionRows.map((row) => ({
              nameVi: row.nameVi,
              nameEn: row.nameEn,
              price: row.price,
              isAvailable: row.isAvailable,
              displayOrder: row.displayOrder,
            })),
          },
        },
        select: { id: true, nameVi: true },
      });
      await recordAudit(
        user,
        {
          action: "CREATE",
          entityType: "MenuOptionGroup",
          entityId: created.id,
          summary: `Thêm nhóm tuỳ chọn ${created.nameVi}`,
          changes: after as Prisma.InputJsonValue,
        },
        tx,
      );
    });
  }
  refreshPublicContent();
  redirect(OPTIONS_PATH);
}

/** Xoá nhóm tuỳ chọn (cùng các lựa chọn): chỉ ADMIN. Đơn cũ giữ nguyên (đã lưu ảnh chụp). */
export async function deleteOptionGroup(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await requireRole("ADMIN");
  const id = idSchema.parse(text(formData, "id"));
  const deleted = await db.$transaction(async (tx) => {
    const group = await tx.menuOptionGroup.findUnique({ where: { id }, select: { nameVi: true } });
    if (!group) return null;
    await tx.menuOptionGroup.delete({ where: { id } });
    await recordAudit(
      user,
      { action: "DELETE", entityType: "MenuOptionGroup", entityId: id, summary: `Xoá nhóm tuỳ chọn ${group.nameVi}` },
      tx,
    );
    return group;
  });
  if (!deleted) return { status: "error", message: "Nhóm tuỳ chọn này không còn tồn tại." };
  refreshPublicContent();
  redirect(OPTIONS_PATH);
}
