import { addDays, shopNow, type DayHours, type SpecialDay } from "@/lib/hours";
import { db } from "@/server/db";
import { cachePublicContent } from "@/server/public-cache";

export type PublicBranch = {
  name: string;
  address: string;
  phone: string;
  zaloPhone: string | null;
  googleMapsUrl: string | null;
  /** Toạ độ quán (đặt ở CMS) – nút Chỉ đường mở thẳng đường đi tới đây. */
  latitude: number | null;
  longitude: number | null;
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
 * Có cache (src/server/public-cache.ts): header, footer, thanh dưới, trang Liên hệ dùng chung, nằm sẵn trong khung tĩnh.
 * Dữ liệu chỉ là giờ mở cửa đã lưu; "đang mở / đã đóng" phải tính theo giờ thật ở component (gọi `connection()` trước).
 * Bản cache cũ vài giờ chỉ thừa vài ngày đặc biệt đã qua – không ảnh hưởng cách tính hôm nay.
 */
export async function getMainBranch(): Promise<PublicBranch | null> {
  "use cache";
  cachePublicContent();
  return readMainBranch();
}

/** Đọc chi nhánh chính không qua cache – dùng trong Server Action (vd. kiểm tra giờ mở khi nhận đơn). */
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
      latitude: true,
      longitude: true,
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
