"use server";

import { refresh } from "next/cache";
import type { Prisma } from "@/generated/prisma/client";
import type { FormState } from "@/lib/form-state";
import { DAY_NAMES, describeInterval, formatShopDate, shopNow } from "@/lib/hours";
import { describeChanges, diffFields, type Changes } from "@/server/audit/describe";
import { recordAudit } from "@/server/audit/log";
import { requireRole } from "@/server/auth/session";
import {
  parseBranchForm,
  readBranchForm,
  readSpecialDayForm,
  specialDaySchema,
  type DayHoursInput,
  type SpecialDayInput,
} from "@/server/branch/schemas";
import { db } from "@/server/db";
import { fieldErrorsOf, idSchema, text } from "@/server/menu/schemas";
import { refreshPublicContent } from "@/server/public-cache";

const BRANCH_FIELDS = {
  id: true,
  name: true,
  address: true,
  phone: true,
  zaloPhone: true,
  googleMapsUrl: true,
  latitude: true,
  longitude: true,
  hoursNoteVi: true,
  hoursNoteEn: true,
} as const;

function dayLabel(day: Pick<DayHoursInput, "isClosed" | "opensMinute" | "closesMinute"> | undefined): string {
  if (!day) return "(chưa có)";
  return describeInterval(day.isClosed ? null : { opens: day.opensMinute, closes: day.closesMinute }, "vi");
}

function specialLabel(day: Pick<SpecialDayInput, "isClosed" | "opensMinute" | "closesMinute">): string {
  if (day.isClosed || day.opensMinute === null || day.closesMinute === null) return "nghỉ cả ngày";
  return describeInterval({ opens: day.opensMinute, closes: day.closesMinute }, "vi");
}

/** Lưu thông tin chi nhánh + giờ mở cửa 7 ngày. Chỉ ADMIN. */
export async function saveBranch(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await requireRole("ADMIN");
  const values = readBranchForm(formData);
  const result = parseBranchForm(values);
  if (!result.ok) {
    return { status: "error", message: "Kiểm tra lại các ô báo lỗi.", fieldErrors: result.fieldErrors, values };
  }

  const before = await db.branch.findFirst({
    orderBy: { createdAt: "asc" },
    select: { ...BRANCH_FIELDS, openingHours: true },
  });
  if (!before) return { status: "error", message: "Chưa có chi nhánh trong hệ thống (chạy seed)." };

  const { id, openingHours, ...beforeFields } = before;
  const changes: Changes = diffFields(beforeFields, result.branch);
  const hourParts: string[] = [];
  for (const day of result.hours) {
    const old = openingHours.find((h) => h.dayOfWeek === day.dayOfWeek);
    const from = dayLabel(old);
    const to = dayLabel(day);
    if (from !== to) {
      changes[`hours_${day.dayOfWeek}`] = { from, to };
      hourParts.push(`${DAY_NAMES.vi[day.dayOfWeek]} ${from} → ${to}`);
    }
  }

  if (Object.keys(changes).length === 0) {
    return { status: "success", message: "Không có gì thay đổi." };
  }

  const fieldText = describeChanges(diffFields(beforeFields, result.branch));
  const summary = [fieldText, hourParts.length ? `giờ mở cửa: ${hourParts.join("; ")}` : ""]
    .filter(Boolean)
    .join(", ");

  await db.$transaction(async (tx) => {
    await tx.branch.update({ where: { id }, data: result.branch });
    for (const { dayOfWeek, ...hours } of result.hours) {
      await tx.openingHours.upsert({
        where: { branchId_dayOfWeek: { branchId: id, dayOfWeek } },
        create: { branchId: id, dayOfWeek, ...hours },
        update: hours,
      });
    }
    await recordAudit(
      user,
      {
        action: "UPDATE",
        entityType: "Branch",
        entityId: id,
        summary: `Sửa thông tin quán: ${summary}`,
        changes: changes as Prisma.InputJsonValue,
      },
      tx,
    );
  });
  refreshPublicContent();
  refresh();
  return { status: "success", message: "Đã lưu." };
}

const DATE_TAKEN = "Ngày này đã có trong danh sách. Xoá dòng cũ rồi thêm lại nếu muốn đổi.";

/** Thêm ngày nghỉ / ngày đổi giờ. Chỉ ADMIN. */
export async function addSpecialDay(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await requireRole("ADMIN");
  const raw = readSpecialDayForm(formData);
  const parsed = specialDaySchema(shopNow().date).safeParse(raw);
  if (!parsed.success) {
    return { status: "error", fieldErrors: fieldErrorsOf(parsed.error), values: raw };
  }
  const data = parsed.data;

  const branch = await db.branch.findFirst({ orderBy: { createdAt: "asc" }, select: { id: true } });
  if (!branch) return { status: "error", message: "Chưa có chi nhánh trong hệ thống (chạy seed)." };

  const date = new Date(`${data.date}T00:00:00Z`);
  const exists = await db.specialHours.findUnique({
    where: { branchId_date: { branchId: branch.id, date } },
    select: { id: true },
  });
  if (exists) return { status: "error", fieldErrors: { date: DATE_TAKEN }, values: raw };

  await db.$transaction(async (tx) => {
    const created = await tx.specialHours.create({
      data: { ...data, date, branchId: branch.id },
      select: { id: true },
    });
    await recordAudit(
      user,
      {
        action: "CREATE",
        entityType: "Branch",
        entityId: created.id,
        summary: `Thêm ngày đặc biệt ${formatShopDate(data.date, "vi")}: ${specialLabel(data)}${data.noteVi ? ` (${data.noteVi})` : ""}`,
        changes: { ...data },
      },
      tx,
    );
  });
  refreshPublicContent();
  refresh();
  return { status: "success", message: "Đã thêm." };
}

/** Xoá ngày đặc biệt. Chỉ ADMIN. */
export async function deleteSpecialDay(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await requireRole("ADMIN");
  const parsedId = idSchema.safeParse(text(formData, "id"));
  if (!parsedId.success) return { status: "error", message: "Yêu cầu không hợp lệ." };

  const row = await db.specialHours.findUnique({ where: { id: parsedId.data } });
  if (!row) {
    refresh();
    return { status: "error", message: "Ngày này đã bị xoá trước đó." };
  }
  const date = row.date.toISOString().slice(0, 10);
  await db.$transaction(async (tx) => {
    await tx.specialHours.delete({ where: { id: row.id } });
    await recordAudit(
      user,
      {
        action: "DELETE",
        entityType: "Branch",
        entityId: row.id,
        summary: `Xoá ngày đặc biệt ${formatShopDate(date, "vi")}: ${specialLabel(row)}`,
      },
      tx,
    );
  });
  refreshPublicContent();
  refresh();
  return { status: "success", message: "Đã xoá." };
}
