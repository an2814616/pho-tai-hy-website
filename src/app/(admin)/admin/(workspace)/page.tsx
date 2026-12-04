import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { IconArrowRight, IconBowl, IconClock, IconImage, IconNews, IconReceipt } from "@/components/admin/icons";
import { describeInterval, formatShopDate, formatShopDateTime, formatShopDay } from "@/lib/hours";
import { formatPrice } from "@/lib/i18n";
import { requireUser } from "@/server/auth/session";
import { getDashboard } from "@/server/dal/dashboard";
import { POST_TYPE_LABEL } from "@/server/posts/schemas";

/** Trang CMS đọc DB + phiên lúc request: cho phép chặn chờ khi chuyển trang. */
export const instant = false;

export const metadata: Metadata = { title: "Tổng quan" };

function Card({ title, action, children, id }: { title: string; action?: ReactNode; children: ReactNode; id: string }) {
  return (
    <section aria-labelledby={id} data-card={id} className="rounded-xl border border-stone-200 bg-white p-4 shadow-xs sm:p-5">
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

function Empty({ children }: { children: ReactNode }) {
  return <p className="text-sm text-stone-500">{children}</p>;
}

const linkClass = "text-sm font-medium text-red-700 hover:underline";

/** Tổng quan CMS: lối tắt, tình trạng thực đơn, bài cần xử lý, giờ hôm nay; ADMIN có thêm việc cần làm + hoạt động. */
export default async function DashboardPage() {
  const user = await requireUser();
  const d = await getDashboard(user);
  const isAdmin = user.role === "ADMIN";

  const shortcuts = [
    { href: "/admin/content/new", label: "Viết tin / khuyến mãi", Icon: IconNews },
    { href: "/admin/menu/items/new", label: "Thêm món", Icon: IconBowl },
    { href: "/admin/media", label: "Tải ảnh", Icon: IconImage },
    ...(isAdmin ? [{ href: "/admin/settings/branch", label: "Giờ mở cửa & ngày nghỉ", Icon: IconClock }] : []),
  ];
  const orderStats = [
    { label: "Chờ nhận", value: String(d.orders.waiting), tone: d.orders.waiting > 0 ? "text-amber-700" : "text-stone-900", key: "waiting" },
    { label: "Đang làm", value: String(d.orders.inProgress), tone: "text-stone-900", key: "progress" },
    { label: "Hoàn tất hôm nay", value: String(d.orders.completedToday), tone: "text-emerald-700", key: "done" },
    { label: "Doanh thu online hôm nay", value: formatPrice(d.orders.revenueToday, "vi"), tone: "text-red-700", key: "revenue" },
  ];

  const pending = d.checklist?.filter((c) => !c.done).length ?? 0;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-stone-900">Chào {user.name}</h1>
        <p className="mt-1 text-sm text-stone-600">{formatShopDate(d.today, "vi")}</p>
      </div>

      <section
        aria-labelledby="orders-today"
        data-card="orders"
        className="rounded-xl border border-stone-200 bg-white p-4 shadow-xs sm:p-5"
      >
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
          {orderStats.map((s) => (
            <div key={s.key} data-stat={s.key} className="rounded-lg bg-stone-50 px-3 py-3 ring-1 ring-stone-100">
              <dt className="text-xs font-medium text-stone-600">{s.label}</dt>
              <dd className={`mt-1 text-2xl font-bold tabular-nums ${s.tone}`}>{s.value}</dd>
            </div>
          ))}
        </dl>
      </section>

      <nav aria-label="Lối tắt" className="flex flex-wrap gap-2">
        {shortcuts.map(({ href, label, Icon }) => (
          <Link
            key={href}
            href={href}
            className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-white px-4 text-sm font-medium text-stone-800 ring-1 ring-stone-300 transition-colors hover:text-red-700 hover:ring-red-300"
          >
            <Icon width={18} height={18} className="text-stone-500" />
            {label}
          </Link>
        ))}
      </nav>

      {d.checklist && pending > 0 && (
        <Card id="launch" title={`Sẵn sàng mở web (còn ${pending} việc)`}>
          {/* Thanh tiến độ: việc đã xong / tổng số việc */}
          <div className="mb-3 flex items-center gap-3 text-xs text-stone-600">
            <div
              role="progressbar"
              aria-label="Tiến độ chuẩn bị mở web"
              aria-valuemin={0}
              aria-valuemax={d.checklist.length}
              aria-valuenow={d.checklist.length - pending}
              className="h-2 flex-1 overflow-hidden rounded-full bg-stone-100"
            >
              <div
                className="h-full rounded-full bg-emerald-600"
                style={{ width: `${Math.round(((d.checklist.length - pending) / d.checklist.length) * 100)}%` }}
              />
            </div>
            <span className="tabular-nums">
              {d.checklist.length - pending}/{d.checklist.length}
            </span>
          </div>
          <ul className="divide-y divide-stone-100">
            {d.checklist
              .filter((c) => !c.done)
              .map((c) => (
                <li key={c.label} data-done="false">
                  <Link
                    href={c.href}
                    className="flex min-h-11 items-center gap-3 py-1.5 text-sm text-stone-900 hover:text-red-700"
                  >
                    <span aria-hidden="true" className="inline-flex size-5 shrink-0 rounded-full border border-stone-400" />
                    <span className="min-w-0 flex-1 break-words">{c.label}</span>
                    <IconArrowRight width={16} height={16} className="shrink-0 text-stone-400" />
                    <span className="sr-only">(chưa xong)</span>
                  </Link>
                </li>
              ))}
          </ul>
          {pending < d.checklist.length && (
            <details className="mt-2 text-sm">
              <summary className="inline-flex min-h-11 cursor-pointer items-center text-stone-600">
                Đã xong ({d.checklist.length - pending})
              </summary>
              <ul className="space-y-1.5 pb-1">
                {d.checklist
                  .filter((c) => c.done)
                  .map((c) => (
                    <li key={c.label} data-done="true" className="flex items-start gap-3 text-stone-500">
                      <span
                        aria-hidden="true"
                        className="mt-0.5 inline-flex size-5 shrink-0 items-center justify-center rounded-full bg-emerald-600 text-xs text-white"
                      >
                        ✓
                      </span>
                      <span className="line-through">{c.label}</span>
                      <span className="sr-only">(đã xong)</span>
                    </li>
                  ))}
              </ul>
            </details>
          )}
        </Card>
      )}

      <div className="grid gap-4 md:grid-cols-2">
        <Card id="hours" title="Hôm nay" action={isAdmin ? <Link href="/admin/settings/branch" className={linkClass}>Sửa giờ</Link> : undefined}>
          {d.hours ? (
            <div className="space-y-3 text-sm">
              <p>
                <span
                  className={`mr-2 rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                    d.hours.isOpen ? "bg-emerald-100 text-emerald-800" : "bg-stone-200 text-stone-700"
                  }`}
                >
                  {d.hours.isOpen ? "Đang mở cửa" : "Đang đóng cửa"}
                </span>
                Giờ hôm nay: <strong>{describeInterval(d.hours.today, "vi")}</strong>
                {d.hours.special?.noteVi && <span className="text-stone-600"> · {d.hours.special.noteVi}</span>}
              </p>
              <div>
                <p className="mb-1 font-medium text-stone-800">Ngày đặc biệt sắp tới</p>
                {d.upcomingSpecial.length === 0 ? (
                  <Empty>Không có ngày nghỉ hay đổi giờ nào trong 30 ngày tới.</Empty>
                ) : (
                  <ul className="space-y-1 text-stone-700">
                    {d.upcomingSpecial.map((s) => (
                      <li key={s.date}>
                        {formatShopDate(s.date, "vi")}:{" "}
                        {s.isClosed || s.opensMinute === null || s.closesMinute === null
                          ? "Nghỉ"
                          : describeInterval({ opens: s.opensMinute, closes: s.closesMinute }, "vi")}
                        {s.noteVi && <span className="text-stone-500"> · {s.noteVi}</span>}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          ) : (
            <Empty>Chưa có thông tin chi nhánh.</Empty>
          )}
        </Card>

        <Card id="menu" title="Thực đơn" action={<Link href="/admin/menu" className={linkClass}>Quản lý</Link>}>
          <dl className="grid grid-cols-3 gap-3 text-center">
            {[
              { label: "Đang bán", value: d.menu.selling, tone: "text-emerald-700" },
              { label: "Hết món", value: d.menu.soldOut, tone: "text-amber-700" },
              { label: "Đang ẩn", value: d.menu.hidden, tone: "text-stone-600" },
            ].map((s) => (
              <div key={s.label} className="rounded-lg bg-stone-50 p-3">
                <dt className="text-xs text-stone-600">{s.label}</dt>
                <dd data-stat={s.label} className={`text-2xl font-bold ${s.tone}`}>
                  {s.value}
                </dd>
              </div>
            ))}
          </dl>
          {d.menu.soldOut > 0 && (
            <p className="mt-3 text-xs text-stone-500">Nhớ bật lại các món “Hết món” khi có hàng.</p>
          )}
        </Card>

        <Card id="posts" title="Bài viết cần xử lý" action={<Link href="/admin/content" className={linkClass}>Tất cả bài</Link>}>
          <div className="space-y-3 text-sm">
            <PostList
              title="Bản nháp"
              empty="Không có bản nháp."
              items={d.drafts.map((p) => ({ id: p.id, title: p.titleVi, meta: `${POST_TYPE_LABEL[p.type]} · sửa ${formatShopDay(p.updatedAt, "vi")}` }))}
            />
            <PostList
              title="Hẹn giờ đăng"
              empty="Không có bài hẹn giờ."
              items={d.scheduled.map((p) => ({
                id: p.id,
                title: p.titleVi,
                meta: `${POST_TYPE_LABEL[p.type]} · đăng lúc ${p.publishedAt ? formatShopDateTime(p.publishedAt, "vi") : ""}`,
              }))}
            />
            <PostList
              title="Khuyến mãi sắp hết hạn (7 ngày)"
              empty="Không có khuyến mãi nào sắp hết hạn."
              items={d.endingOffers.map((p) => ({
                id: p.id,
                title: p.titleVi,
                meta: p.promoEndsOn ? `đến hết ${formatShopDate(p.promoEndsOn.toISOString().slice(0, 10), "vi")}` : "",
              }))}
            />
          </div>
        </Card>

        {isAdmin && (
          <Card id="activity" title="Hoạt động gần đây" action={<Link href="/admin/audit" className={linkClass}>Nhật ký</Link>}>
            {d.recent.length === 0 ? (
              <Empty>Chưa có thay đổi nào.</Empty>
            ) : (
              <ul className="space-y-2 text-sm">
                {d.recent.map((r) => (
                  <li key={r.id}>
                    <p className="text-stone-900">{r.summary}</p>
                    <p className="text-xs text-stone-500">
                      {r.userName} · {formatShopDateTime(r.createdAt, "vi")}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        )}
      </div>
    </div>
  );
}

function PostList({ title, empty, items }: { title: string; empty: string; items: { id: string; title: string; meta: string }[] }) {
  return (
    <div>
      <p className="mb-1 font-medium text-stone-800">{title}</p>
      {items.length === 0 ? (
        <Empty>{empty}</Empty>
      ) : (
        <ul className="space-y-1">
          {items.map((p) => (
            <li key={p.id}>
              <Link href={`/admin/content/${p.id}`} className="text-stone-900 hover:text-red-700 hover:underline">
                {p.title}
              </Link>
              <span className="text-xs text-stone-500"> · {p.meta}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
