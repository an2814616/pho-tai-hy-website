import { addDays, shopNow, todayStatus } from "@/lib/hours";
import { SEED_ADDRESS, SEED_PHONE } from "@/lib/placeholders";
import type { CurrentUser } from "@/server/auth/session";
import { db } from "@/server/db";
import { specialDaySelect, toIsoDate } from "./branch";


export type ChecklistItem = { label: string; href: string; done: boolean };

/**
 * Số liệu trang Tổng quan CMS. Mọi vai trò xem được phần chung; nhật ký và danh sách
 * cần làm trước khi ra mắt chỉ trả cho ADMIN. Gọi lúc request (trang CMS, sau requireUser).
 */
export async function getDashboard(user: CurrentUser) {
  const now = new Date();
  const today = shopNow(now).date;
  const todayDate = new Date(`${today}T00:00:00Z`);
  const soon = new Date(`${addDays(today, 7)}T00:00:00Z`);
  const isAdmin = user.role === "ADMIN";

  const [items, drafts, scheduled, endingOffers, branch, site, itemsWithoutImage, recent] = await Promise.all([
    db.menuItem.groupBy({ by: ["isActive", "isAvailable"], _count: { _all: true } }),
    db.post.findMany({
      where: { status: "DRAFT" },
      orderBy: { updatedAt: "desc" },
      take: 5,
      select: { id: true, titleVi: true, type: true, updatedAt: true },
    }),
    db.post.findMany({
      where: { status: "PUBLISHED", publishedAt: { gt: now } },
      orderBy: { publishedAt: "asc" },
      take: 5,
      select: { id: true, titleVi: true, type: true, publishedAt: true },
    }),
    // Khuyến mãi đang chạy, hết hạn trong 7 ngày tới
    db.post.findMany({
      where: {
        type: "PROMOTION",
        status: "PUBLISHED",
        publishedAt: { lte: now },
        promoEndsOn: { gte: todayDate, lte: soon },
      },
      orderBy: { promoEndsOn: "asc" },
      take: 5,
      select: { id: true, titleVi: true, promoEndsOn: true },
    }),
    db.branch.findFirst({
      where: { isActive: true },
      orderBy: { createdAt: "asc" },
      select: {
        address: true,
        phone: true,
        googleMapsUrl: true,
        openingHours: { select: { dayOfWeek: true, isClosed: true, opensMinute: true, closesMinute: true } },
        specialHours: {
          where: { date: { gte: new Date(`${addDays(today, -1)}T00:00:00Z`), lte: new Date(`${addDays(today, 30)}T00:00:00Z`) } },
          orderBy: { date: "asc" },
          select: specialDaySelect,
        },
      },
    }),
    isAdmin ? db.siteSetting.findUnique({ where: { id: "site" }, select: { heroImageId: true } }) : null,
    isAdmin ? db.menuItem.count({ where: { isActive: true, imageId: null } }) : 0,
    isAdmin
      ? db.auditLog.findMany({
          where: { action: { not: "SIGN_IN" } },
          orderBy: { createdAt: "desc" },
          take: 8,
          select: { id: true, userName: true, summary: true, createdAt: true },
        })
      : [],
  ]);

  const count = (pred: (row: (typeof items)[number]) => boolean) =>
    items.filter(pred).reduce((sum, row) => sum + row._count._all, 0);
  const menu = {
    selling: count((r) => r.isActive && r.isAvailable),
    soldOut: count((r) => r.isActive && !r.isAvailable),
    hidden: count((r) => !r.isActive),
  };

  const special = branch?.specialHours.map((s) => ({ ...s, date: toIsoDate(s.date) })) ?? [];
  const hours = branch ? todayStatus(branch.openingHours, special, now) : null;
  const upcomingSpecial = special.filter((s) => s.date > today).slice(0, 5);

  const checklist: ChecklistItem[] | null = isAdmin
    ? [
        { label: "Điền địa chỉ thật của quán", href: "/admin/settings/branch", done: !!branch && branch.address !== SEED_ADDRESS },
        { label: "Điền số điện thoại thật", href: "/admin/settings/branch", done: !!branch && branch.phone !== SEED_PHONE },
        { label: "Thêm link Google Maps", href: "/admin/settings/branch", done: !!branch?.googleMapsUrl },
        { label: "Chọn ảnh lớn cho trang chủ", href: "/admin/settings/site", done: !!site?.heroImageId },
        {
          label: itemsWithoutImage > 0 ? `Thêm ảnh cho ${itemsWithoutImage} món đang hiện chưa có ảnh` : "Mọi món đang hiện đều có ảnh",
          href: "/admin/menu",
          done: itemsWithoutImage === 0,
        },
      ]
    : null;

  // Đơn online (bước 17e): đang chờ / đang làm (mọi ngày) + hoàn tất & doanh thu hôm nay (giờ VN)
  const dayStart = new Date(`${today}T00:00:00+07:00`);
  const [activeOrders, doneToday] = await Promise.all([
    db.order.groupBy({
      by: ["status"],
      where: { status: { in: ["NEW", "PREPARING", "DELIVERING"] } },
      _count: { _all: true },
    }),
    db.order.aggregate({
      where: { status: "COMPLETED", createdAt: { gte: dayStart } },
      _count: { _all: true },
      _sum: { total: true },
    }),
  ]);
  const countOf = (status: string) => activeOrders.find((row) => row.status === status)?._count._all ?? 0;
  const orders = {
    waiting: countOf("NEW"),
    inProgress: countOf("PREPARING") + countOf("DELIVERING"),
    completedToday: doneToday._count._all,
    revenueToday: doneToday._sum.total ?? 0,
  };

  return { today, menu, drafts, scheduled, endingOffers, hours, upcomingSpecial, checklist, recent, orders };
}

export type Dashboard = Awaited<ReturnType<typeof getDashboard>>;
