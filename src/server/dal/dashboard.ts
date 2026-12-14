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
    isAdmin
      ? db.siteSetting.findUnique({
          where: { id: "site" },
          select: {
            heroImageId: true,
            facebookUrl: true,
            instagramUrl: true,
            tiktokUrl: true,
            deliveryEnabled: true,
            orderingEnabled: true,
            googleReviewUrl: true,
            bowlImageId: true,
          },
        })
      : null,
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

  // Bước 23: thêm việc nội dung cần xong trước khi mở web (chỉ ADMIN).
  const [itemsWithoutEnglish, mediaWithoutAlt, publishedPosts] = isAdmin
    ? await Promise.all([
        db.menuItem.count({ where: { isActive: true, OR: [{ nameEn: null }, { nameEn: "" }] } }),
        db.mediaAsset.count({ where: { altVi: "" } }),
        db.post.count({ where: { status: "PUBLISHED", publishedAt: { lte: now } } }),
      ])
    : [0, 0, 0];
  const hasSocial = Boolean(site?.facebookUrl || site?.instagramUrl || site?.tiktokUrl);

  // Bước 48: tình trạng các phần trang chủ (chỉ ADMIN) + món đang hết (mọi vai trò – để bật lại khi có hàng).
  const [bowlParts, moments, momentsWithoutImage, soldOutItems, orderingOn] = await Promise.all([
    isAdmin ? db.bowlPart.count() : 0,
    isAdmin ? db.behindMoment.count() : 0,
    isAdmin ? db.behindMoment.count({ where: { imageId: null } }) : 0,
    db.menuItem.findMany({
      where: { isActive: true, isAvailable: false },
      orderBy: { nameVi: "asc" },
      take: 8,
      select: { id: true, nameVi: true },
    }),
    isAdmin
      ? Promise.resolve(Boolean(site?.orderingEnabled))
      : db.siteSetting.findUnique({ where: { id: "site" }, select: { orderingEnabled: true } }).then((row) => Boolean(row?.orderingEnabled)),
  ]);
  const homepage = isAdmin
    ? {
        bowlReady: Boolean(site?.bowlImageId) && bowlParts >= 2,
        bowlParts,
        moments,
        momentsWithoutImage,
        hasReviewLink: Boolean(site?.googleReviewUrl),
      }
    : null;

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
        {
          label:
            itemsWithoutEnglish > 0
              ? `Thêm tên tiếng Anh cho ${itemsWithoutEnglish} món đang hiện`
              : "Mọi món đang hiện đều có tên tiếng Anh",
          href: "/admin/menu",
          done: itemsWithoutEnglish === 0,
        },
        {
          label: mediaWithoutAlt > 0 ? `Điền chú thích cho ${mediaWithoutAlt} ảnh` : "Mọi ảnh đều có chú thích",
          href: "/admin/media",
          done: mediaWithoutAlt === 0,
        },
        { label: "Đăng ít nhất 1 tin tức hoặc khuyến mãi", href: "/admin/content/new", done: publishedPosts > 0 },
        { label: "Thêm link Facebook / TikTok của quán", href: "/admin/settings/site", done: hasSocial },
        {
          label: "Lưu phần Giải phẫu tô phở cho trang chủ (ảnh + ít nhất 2 điểm)",
          href: "/admin/homepage",
          done: Boolean(site?.bowlImageId) && bowlParts >= 2,
        },
        { label: "Lưu các khoảnh khắc “Đằng sau mỗi tô phở”", href: "/admin/homepage/behind", done: moments > 0 },
        {
          label: momentsWithoutImage > 0 ? `Thêm ảnh cho ${momentsWithoutImage} khoảnh khắc “Đằng sau mỗi tô phở”` : "Mọi khoảnh khắc đều có ảnh",
          href: "/admin/homepage/behind",
          done: momentsWithoutImage === 0,
        },
        { label: "Dán link viết đánh giá Google", href: "/admin/settings/site", done: Boolean(site?.googleReviewUrl) },
        {
          // Chỉ kiểm tra có/không – không đọc hay hiện giá trị khoá.
          label: "Giao hàng đang bật nhưng chưa có khoá bản đồ Goong – khách chưa đặt giao được",
          href: "/admin/settings/ordering",
          done:
            !site?.deliveryEnabled ||
            (Boolean(process.env.GOONG_API_KEY) && Boolean(process.env.NEXT_PUBLIC_GOONG_MAPTILES_KEY)),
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

  return { today, menu, drafts, scheduled, endingOffers, hours, upcomingSpecial, checklist, recent, orders, homepage, soldOutItems, orderingOn };
}

export type Dashboard = Awaited<ReturnType<typeof getDashboard>>;
