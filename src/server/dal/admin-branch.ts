import { shopNow } from "@/lib/hours";
import { requireRole } from "@/server/auth/session";
import { db } from "@/server/db";
import { specialDaySelect, toIsoDate } from "./branch";

/** Chi nhánh chính cho trang cấu hình (chỉ ADMIN), kèm giờ cố định và ngày đặc biệt từ hôm nay. */
export async function getAdminBranch() {
  await requireRole("ADMIN");
  const today = new Date(`${shopNow().date}T00:00:00Z`);
  const branch = await db.branch.findFirst({
    orderBy: { createdAt: "asc" },
    select: {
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
      openingHours: {
        orderBy: { dayOfWeek: "asc" },
        select: { dayOfWeek: true, isClosed: true, opensMinute: true, closesMinute: true },
      },
      specialHours: {
        where: { date: { gte: today } },
        orderBy: { date: "asc" },
        select: { id: true, ...specialDaySelect },
      },
    },
  });
  if (!branch) return null;
  return {
    ...branch,
    specialHours: branch.specialHours.map((s) => ({ ...s, date: toIsoDate(s.date) })),
  };
}

export type AdminBranch = NonNullable<Awaited<ReturnType<typeof getAdminBranch>>>;
