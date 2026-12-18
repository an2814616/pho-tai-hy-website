import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { IconArrowRight, IconBowl, IconClock, IconExternal, IconImage, IconNews, IconReceipt } from "@/components/admin/icons";
import { describeInterval, formatShopDate, formatShopDateTime, formatShopDay } from "@/lib/hours";
import { formatPrice } from "@/lib/i18n";
import { requireUser } from "@/server/auth/session";
import { getDashboard } from "@/server/dal/dashboard";
import { POST_TYPE_LABEL } from "@/server/posts/schemas";

/** Trang CMS đọc DB + phiên lúc request: cho phép chặn chờ khi chuyển trang. */
export const instant = false;

export const metadata: Metadata = { title: "Tổng quan" };

const cardClass = "rounded-xl border border-stone-200 bg-white p-4 shadow-xs sm:p-5";
const linkClass = "text-sm font-medium text-red-700 hover:underline";

function Card({ title, action, children, id }: { title: string; action?: ReactNode; children: ReactNode; id: string }) {
  return (
    <section aria-labelledby={id} data-card={id} className={cardClass}>
      <div className="mb-3 flex items-baseline justify-between gap-2">
        <h2 id={id} className="font-display text-lg font-semibold text-stone-900">
          {title}
        </h2>
        {action}
      </div>
      {children}
    </section>
  );
}

type Todo = { key: string; href: string; title: string; meta: string };

/**
 * Tổng quan CMS (gọn lại 19/12/2026 – chủ quán thấy trang cũ quá rối): chào + giờ hôm nay → 4 lối tắt lớn →
 * đơn online (chỉ khi đang nhận đơn / còn đơn) → món đang hết → việc cần làm (chỉ hiện khi có việc).
 */
export default async function DashboardPage() {
  const user = await requireUser();
  const d = await getDashboard();
  const isAdmin = user.role === "ADMIN";
  const showOrders = d.orderingOn || d.orders.waiting + d.orders.inProgress > 0;

  const shortcuts = [
    { href: "/admin/menu", label: "Thực đơn & hết món", Icon: IconBowl },
    { href: "/admin/content/new", label: "Viết tin / khuyến mãi", Icon: IconNews },
    { href: "/admin/media", label: "Tải ảnh", Icon: IconImage },
    ...(isAdmin ? [{ href: "/admin/settings/branch", label: "Giờ mở cửa & ngày nghỉ", Icon: IconClock }] : []),
  ];

  const todos: Todo[] = [
    ...d.drafts.map((p) => ({
      key: `draft-${p.id}`,
      href: `/admin/content/${p.id}`,
      title: p.titleVi,
      meta: `${POST_TYPE_LABEL[p.type]} nháp · sửa ${formatShopDay(p.updatedAt, "vi")}`,
    })),
    ...d.scheduled.map((p) => ({
      key: `scheduled-${p.id}`,
      href: `/admin/content/${p.id}`,
      title: p.titleVi,
      meta: `Hẹn đăng lúc ${p.publishedAt ? formatShopDateTime(p.publishedAt, "vi") : ""}`,
    })),
    ...d.endingOffers.map((p) => ({
      key: `offer-${p.id}`,
      href: `/admin/content/${p.id}`,
      title: p.titleVi,
      meta: p.promoEndsOn ? `Khuyến mãi hết hạn ${formatShopDate(p.promoEndsOn.toISOString().slice(0, 10), "vi")}` : "Khuyến mãi sắp hết hạn",
    })),
    ...d.upcomingSpecial.map((s) => ({
      key: `special-${s.date}`,
      href: isAdmin ? "/admin/settings/branch" : "/admin",
      title: formatShopDate(s.date, "vi"),
      meta: `${
        s.isClosed || s.opensMinute === null || s.closesMinute === null
          ? "Nghỉ"
          : `Đổi giờ: ${describeInterval({ opens: s.opensMinute, closes: s.closesMinute }, "vi")}`
      }${s.noteVi ? ` · ${s.noteVi}` : ""}`,
    })),
  ];

  return (
    <div className="max-w-3xl space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-stone-900">Chào {user.name}</h1>
          <p className="mt-1 text-sm text-stone-600">
            {formatShopDate(d.today, "vi")}
            {d.hours && (
              <>
                {" · "}
                <span className={`font-semibold ${d.hours.isOpen ? "text-emerald-700" : "text-stone-700"}`}>
                  {d.hours.isOpen ? "Đang mở cửa" : "Đang đóng cửa"}
                </span>{" "}
                ({describeInterval(d.hours.today, "vi")})
              </>
            )}
          </p>
        </div>
        <a
          href="/"
          target="_blank"
          rel="noreferrer"
          className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-white px-4 text-sm font-medium text-stone-800 ring-1 ring-stone-300 hover:text-red-700 hover:ring-red-300"
        >
          <IconExternal width={18} height={18} className="text-stone-500" />
          Xem website
        </a>
      </div>

      <nav aria-label="Lối tắt" className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {shortcuts.map(({ href, label, Icon }) => (
          <Link
            key={href}
            href={href}
            className="flex min-h-20 flex-col items-start justify-between gap-2 rounded-xl bg-white p-4 text-sm font-semibold text-stone-900 ring-1 ring-stone-200 transition-colors hover:text-red-700 hover:ring-red-300"
          >
            <Icon width={22} height={22} className="text-red-700" />
            {label}
          </Link>
        ))}
      </nav>

      {showOrders && (
        <section aria-labelledby="orders-today" data-card="orders" className={cardClass}>
          <div className="mb-3 flex items-center justify-between gap-2">
            <h2 id="orders-today" className="flex items-center gap-2 font-display text-lg font-semibold text-stone-900">
              <IconReceipt className="text-red-700" />
              Đơn online
            </h2>
            <Link href="/admin/orders" className={`inline-flex items-center gap-1 ${linkClass}`}>
              Xem đơn <IconArrowRight width={16} height={16} />
            </Link>
          </div>
          <dl className="grid grid-cols-2 gap-3 md:grid-cols-4">
            {[
              { label: "Chờ nhận", value: String(d.orders.waiting), tone: d.orders.waiting > 0 ? "text-amber-700" : "text-stone-900", key: "waiting" },
              { label: "Đang làm", value: String(d.orders.inProgress), tone: "text-stone-900", key: "progress" },
              { label: "Hoàn tất hôm nay", value: String(d.orders.completedToday), tone: "text-emerald-700", key: "done" },
              { label: "Doanh thu online hôm nay", value: formatPrice(d.orders.revenueToday, "vi"), tone: "text-red-700", key: "revenue" },
            ].map((s) => (
              <div key={s.key} data-stat={s.key} className="rounded-lg bg-stone-50 px-3 py-3 ring-1 ring-stone-100">
                <dt className="text-xs font-medium text-stone-600">{s.label}</dt>
                <dd className={`mt-1 text-2xl font-bold tabular-nums ${s.tone}`}>{s.value}</dd>
              </div>
            ))}
          </dl>
        </section>
      )}

      <Card id="soldout" title="Món đang hết" action={<Link href="/admin/menu" className={linkClass}>Thực đơn</Link>}>
        {d.soldOutItems.length === 0 ? (
          <p className="text-sm text-stone-500">Không có món nào đang “Hết món”.</p>
        ) : (
          <>
            <ul className="flex flex-wrap gap-2">
              {d.soldOutItems.map((item) => (
                <li key={item.id}>
                  <Link
                    href="/admin/menu"
                    className="inline-flex min-h-10 items-center rounded-full bg-amber-50 px-3 text-sm font-medium text-amber-900 ring-1 ring-amber-200 hover:ring-amber-400"
                  >
                    {item.nameVi}
                  </Link>
                </li>
              ))}
            </ul>
            <p className="mt-3 text-xs text-stone-500">Có hàng lại thì vào Thực đơn bấm “Hết món” để bật lại “Còn món”.</p>
          </>
        )}
      </Card>

      {todos.length > 0 && (
        <Card id="todo" title={`Việc cần làm (${todos.length})`}>
          <ul className="divide-y divide-stone-100">
            {todos.map((todo) => (
              <li key={todo.key}>
                <Link href={todo.href} className="flex min-h-12 items-center gap-3 py-2 text-sm hover:text-red-700">
                  <span className="min-w-0 flex-1">
                    <span className="block font-medium text-stone-900">{todo.title}</span>
                    <span className="block text-xs text-stone-500">{todo.meta}</span>
                  </span>
                  <IconArrowRight width={16} height={16} className="shrink-0 text-stone-400" />
                </Link>
              </li>
            ))}
          </ul>
        </Card>
      )}
    </div>
  );
}
