import { io } from "next/cache";
import { db } from "@/server/db";

export type PublicBranch = {
  name: string;
  address: string;
  phone: string;
  googleMapsUrl: string | null;
  openingHoursVi: string;
  openingHoursEn: string | null;
};

/**
 * Chi nhánh đang hoạt động (MVP: 1 chi nhánh).
 * Đọc lúc có request (`io()`), nên phải gọi bên trong `<Suspense>`; build không cần DB.
 */
export async function getMainBranch(): Promise<PublicBranch | null> {
  await io();
  return db.branch.findFirst({
    where: { isActive: true },
    orderBy: { createdAt: "asc" },
    select: {
      name: true,
      address: true,
      phone: true,
      googleMapsUrl: true,
      openingHoursVi: true,
      openingHoursEn: true,
    },
  });
}
