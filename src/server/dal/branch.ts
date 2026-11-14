import { io } from "next/cache";
import { cache } from "react";
import { addDays, shopNow, type DayHours, type SpecialDay } from "@/lib/hours";
import { db } from "@/server/db";

export type PublicBranch = {
  name: string;
  address: string;
  phone: string;
  zaloPhone: string | null;
  googleMapsUrl: string | null;
  hoursNoteVi: string | null;
  hoursNoteEn: string | null;
  /** 7 dòng, sắp theo dayOfWeek (0 = Chủ nhật). */
  openingHours: DayHours[];
  /** Ngày đặc biệt từ hôm qua (giờ VN) trở đi – hôm qua dùng cho khung giờ qua nửa đêm. */
  specialHours: SpecialDay[];
};

/** Prisma trả cột @db.Date là Date lúc 00:00 UTC → "YYYY-MM-DD". */
export function toIsoDate(date: Date): string {
  return date.toISOString().slice(0, 10);
}

export const specialDaySelect = {
  date: true,
  isClosed: true,
  opensMinute: true,
  closesMinute: true,
  noteVi: true,
  noteEn: true,
} as const;

/**
 * Chi nhánh đang hoạt động (MVP: 1 chi nhánh) + giờ mở cửa.
 * Đọc lúc có request (`io()`), nên phải gọi bên trong `<Suspense>`; build không cần DB.
 * `cache` để header, footer, thanh dưới và trang Liên hệ dùng chung 1 lần đọc.
 */
export const getMainBranch = cache(async (): Promise<PublicBranch | null> => {
  await io();
  return readMainBranch();
});

/** Đọc chi nhánh chính không qua `io()`/`cache` – dùng trong Server Action (vd. kiểm tra giờ mở khi nhận đơn). */
export async function readMainBranch(): Promise<PublicBranch | null> {
  const from = new Date(`${addDays(shopNow().date, -1)}T00:00:00Z`);
  const branch = await db.branch.findFirst({
    where: { isActive: true },
    orderBy: { createdAt: "asc" },
    select: {
      name: true,
      address: true,
      phone: true,
      zaloPhone: true,
      googleMapsUrl: true,
      hoursNoteVi: true,
      hoursNoteEn: true,
      openingHours: {
        orderBy: { dayOfWeek: "asc" },
        select: { dayOfWeek: true, isClosed: true, opensMinute: true, closesMinute: true },
      },
      specialHours: {
        where: { date: { gte: from } },
        orderBy: { date: "asc" },
        take: 30,
        select: specialDaySelect,
      },
    },
  });
  if (!branch) return null;
  return {
    ...branch,
    specialHours: branch.specialHours.map((s) => ({ ...s, date: toIsoDate(s.date) })),
  };
}
