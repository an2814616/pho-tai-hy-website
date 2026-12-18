import { addDays, shopNow, todayStatus } from "@/lib/hours";
import { db } from "@/server/db";
import { specialDaySelect, toIsoDate } from "./branch";

/**
 * Số liệu trang Tổng quan CMS (gọn lại 19/12/2026): giờ hôm nay, món đang hết, việc cần làm (bài nháp, bài hẹn giờ,
 * khuyến mãi sắp hết hạn, ngày đặc biệt sắp tới) và đơn online. Gọi lúc request (trang CMS, sau requireUser).
 */
export async function getDashboard() {
  const now = new Date();
  const today = shopNow(now).date;
  const todayDate = new Date(`${today}T00:00:00Z`);
  const soon = new Date(`${addDays(today, 7)}T00:00:00Z`);

  const [drafts, scheduled, endingOffers, branch, soldOutItems, setting] = await Promise.all([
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
        openingHours: { select: { dayOfWeek: true, isClosed: true, opensMinute: true, closesMinute: true } },
        specialHours: {
          where: { date: { gte: new Date(`${addDays(today, -1)}T00:00:00Z`), lte: new Date(`${addDays(today, 30)}T00:00:00Z`) } },
          orderBy: { date: "asc" },
          select: specialDaySelect,
        },
      },
    }),
    db.menuItem.findMany({
      where: { isActive: true, isAvailable: false },
      orderBy: { nameVi: "asc" },
      take: 12,
      select: { id: true, nameVi: true },
    }),
    db.siteSetting.findUnique({ where: { id: "site" }, select: { orderingEnabled: true } }),
  ]);

  const special = branch?.specialHours.map((s) => ({ ...s, date: toIsoDate(s.date) })) ?? [];
  const hours = branch ? todayStatus(branch.openingHours, special, now) : null;
  const upcomingSpecial = special.filter((s) => s.date > today).slice(0, 5);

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

  return {
    today,
    drafts,
    scheduled,
    endingOffers,
    hours,
    upcomingSpecial,
    orders,
    soldOutItems,
    orderingOn: Boolean(setting?.orderingEnabled),
  };
}

export type Dashboard = Awaited<ReturnType<typeof getDashboard>>;
