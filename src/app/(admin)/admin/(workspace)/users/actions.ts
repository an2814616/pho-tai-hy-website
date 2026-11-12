"use server";

import { randomUUID } from "node:crypto";
import { hashPassword } from "better-auth/crypto";
import { refresh } from "next/cache";
import { Prisma } from "@/generated/prisma/client";
import type { FormState } from "@/lib/form-state";
import { recordAudit } from "@/server/audit/log";
import { requireRole } from "@/server/auth/session";
import { db } from "@/server/db";
import { fieldErrorsOf, idSchema, text } from "@/server/menu/schemas";
import { generateTempPassword } from "@/server/users/password";
import { createUserSchema, readUserForm, ROLE_LABEL, updateUserSchema } from "@/server/users/schemas";

type Tx = Prisma.TransactionClient;

/** Số ADMIN còn hoạt động, không tính `exceptId`. Luôn phải còn ít nhất 1 để không ai bị khoá ngoài CMS. */
async function otherActiveAdmins(tx: Tx, exceptId: string): Promise<number> {
  return tx.user.count({ where: { role: "ADMIN", disabledAt: null, id: { not: exceptId } } });
}

function isUniqueViolation(error: unknown): boolean {
  return error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002";
}

const CONFLICT: FormState = { status: "error", message: "Có người vừa thay đổi tài khoản cùng lúc. Tải lại trang rồi thử lại." };

/**
 * Transaction mức Serializable cho thao tác có chốt "còn ít nhất 1 ADMIN": hai chủ quán khoá / hạ quyền
 * nhau cùng lúc thì một bên bị huỷ (P2034) thay vì cả hai cùng qua.
 */
async function serializable(fn: (tx: Tx) => Promise<FormState>): Promise<FormState> {
  try {
    return await db.$transaction(fn, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2034") return CONFLICT;
    throw error;
  }
}

/**
 * Thêm tài khoản. Mật khẩu tạm sinh ngẫu nhiên, trả về **một lần** trong `message` để ADMIN đưa cho người dùng;
 * không lưu dạng rõ, không ghi vào nhật ký.
 */
export async function createUser(_prev: FormState, formData: FormData): Promise<FormState> {
  const admin = await requireRole("ADMIN");
  const raw = readUserForm(formData);
  const parsed = createUserSchema.safeParse(raw);
  if (!parsed.success) return { status: "error", fieldErrors: fieldErrorsOf(parsed.error), values: raw };
  const { name, email, role } = parsed.data;

  const password = generateTempPassword();
  const hash = await hashPassword(password);
  const userId = randomUUID();
  try {
    await db.$transaction(async (tx) => {
      await tx.user.create({ data: { id: userId, name, email, emailVerified: true, role } });
      await tx.account.create({
        data: { id: randomUUID(), userId, accountId: userId, providerId: "credential", password: hash },
      });
      await recordAudit(
        admin,
        {
          action: "CREATE",
          entityType: "User",
          entityId: userId,
          summary: `Thêm tài khoản ${name} (${email}) – ${ROLE_LABEL[role]}`,
          changes: { name, email, role },
        },
        tx,
      );
    });
  } catch (error) {
    if (isUniqueViolation(error)) return { status: "error", fieldErrors: { email: "Email này đã có tài khoản." }, values: raw };
    throw error;
  }
  refresh();
  return { status: "success", message: `Đã tạo tài khoản cho ${email}.`, secret: password };
}

/** Sửa tên / vai trò. Không tự đổi vai trò của mình; không hạ quyền ADMIN cuối cùng. */
export async function updateUser(_prev: FormState, formData: FormData): Promise<FormState> {
  const admin = await requireRole("ADMIN");
  const id = idSchema.parse(text(formData, "id"));
  const raw = { name: text(formData, "name"), role: text(formData, "role") };
  const parsed = updateUserSchema.safeParse(raw);
  if (!parsed.success) return { status: "error", fieldErrors: fieldErrorsOf(parsed.error), values: raw };
  const data = parsed.data;

  return serializable(async (tx): Promise<FormState> => {
    const before = await tx.user.findUnique({ where: { id }, select: { name: true, email: true, role: true, disabledAt: true } });
    if (!before) return { status: "error", message: "Tài khoản không còn tồn tại." };
    if (id === admin.id && data.role !== before.role) {
      return { status: "error", message: "Không thể tự đổi vai trò của chính mình.", values: raw };
    }
    if (before.role === "ADMIN" && data.role !== "ADMIN" && !before.disabledAt && (await otherActiveAdmins(tx, id)) === 0) {
      return { status: "error", message: "Phải còn ít nhất một chủ quán (ADMIN) đang hoạt động.", values: raw };
    }
    const parts: string[] = [];
    if (data.name !== before.name) parts.push(`tên: ${before.name} → ${data.name}`);
    if (data.role !== before.role) parts.push(`vai trò: ${ROLE_LABEL[before.role]} → ${ROLE_LABEL[data.role]}`);
    if (parts.length === 0) return { status: "success", message: "Không có gì thay đổi." };

    await tx.user.update({ where: { id }, data });
    if (data.role !== before.role) await tx.session.deleteMany({ where: { userId: id } }); // đăng nhập lại để nhận quyền mới
    await recordAudit(
      admin,
      {
        action: "UPDATE",
        entityType: "User",
        entityId: id,
        summary: `Sửa tài khoản ${before.email}: ${parts.join(", ")}`,
        changes: { name: { from: before.name, to: data.name }, role: { from: before.role, to: data.role } },
      },
      tx,
    );
    return { status: "success", message: "Đã lưu." };
  }).then((state) => {
    if (state.status === "success") refresh();
    return state;
  });
}

/** Khoá / mở khoá. Khoá → xoá mọi phiên (đăng xuất ngay trên mọi thiết bị). Không tự khoá mình. */
export async function setUserDisabled(_prev: FormState, formData: FormData): Promise<FormState> {
  const admin = await requireRole("ADMIN");
  const id = idSchema.parse(text(formData, "id"));
  const disable = text(formData, "disable") === "true";
  if (id === admin.id) return { status: "error", message: "Không thể tự khoá tài khoản của chính mình." };

  const state = await serializable(async (tx): Promise<FormState> => {
    const user = await tx.user.findUnique({ where: { id }, select: { email: true, role: true, disabledAt: true } });
    if (!user) return { status: "error", message: "Tài khoản không còn tồn tại." };
    if (Boolean(user.disabledAt) === disable) return { status: "success" }; // bấm lặp: không đổi, không ghi nhật ký
    if (disable && user.role === "ADMIN" && (await otherActiveAdmins(tx, id)) === 0) {
      return { status: "error", message: "Phải còn ít nhất một chủ quán (ADMIN) đang hoạt động." };
    }
    await tx.user.update({ where: { id }, data: { disabledAt: disable ? new Date() : null } });
    if (disable) await tx.session.deleteMany({ where: { userId: id } });
    await recordAudit(
      admin,
      { action: "UPDATE", entityType: "User", entityId: id, summary: `${disable ? "Khoá" : "Mở khoá"} tài khoản ${user.email}` },
      tx,
    );
    return { status: "success", message: disable ? "Đã khoá và đăng xuất mọi thiết bị." : "Đã mở khoá." };
  });
  refresh();
  return state;
}

/** Đặt lại mật khẩu người khác: sinh mật khẩu tạm (hiện một lần), đăng xuất mọi thiết bị của họ. */
export async function resetUserPassword(_prev: FormState, formData: FormData): Promise<FormState> {
  const admin = await requireRole("ADMIN");
  const id = idSchema.parse(text(formData, "id"));
  if (id === admin.id) return { status: "error", message: "Đổi mật khẩu của chính mình ở trang Tài khoản của tôi." };

  const user = await db.user.findUnique({ where: { id }, select: { email: true } });
  if (!user) return { status: "error", message: "Tài khoản không còn tồn tại." };
  const password = generateTempPassword();
  const hash = await hashPassword(password);
  await db.$transaction(async (tx) => {
    const updated = await tx.account.updateMany({ where: { userId: id, providerId: "credential" }, data: { password: hash } });
    if (updated.count === 0) {
      await tx.account.create({ data: { id: randomUUID(), userId: id, accountId: id, providerId: "credential", password: hash } });
    }
    await tx.session.deleteMany({ where: { userId: id } });
    await recordAudit(
      admin,
      { action: "UPDATE", entityType: "User", entityId: id, summary: `Đặt lại mật khẩu cho ${user.email}` },
      tx,
    );
  });
  return { status: "success", message: `Đã đặt lại mật khẩu cho ${user.email} và đăng xuất mọi thiết bị của họ.`, secret: password };
}
