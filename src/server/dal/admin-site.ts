import { requireRole } from "@/server/auth/session";
import { db } from "@/server/db";

/** Nội dung website cho trang cấu hình (chỉ ADMIN). */
export async function getAdminSiteSetting() {
  await requireRole("ADMIN");
  return db.siteSetting.findUnique({ where: { id: "site" } });
}
