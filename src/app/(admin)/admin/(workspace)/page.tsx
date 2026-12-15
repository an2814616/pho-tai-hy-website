import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { IconArrowRight, IconBowl, IconClock, IconExternal, IconImage, IconLayout, IconNews, IconReceipt } from "@/components/admin/icons";
import { Panel } from "@/components/admin/Panel";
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

function Empty({ children }: { children: ReactNode }) {
  return <p className="text-sm text-stone-500">{children}</p>;
}

/** Ô tình trạng nhỏ ở đầu trang: nhãn · giá trị lớn · dòng phụ, cả ô là link tới chỗ sửa. */
function StatusTile({ href, label, value, detail, tone = "text-stone-900", id }: { href: string; label: string; value: ReactNode; detail?: ReactNode; tone?: string; id: string }) {
  return (
    <Link href={href} data-tile={id} className={`${cardClass} group block transition-colors hover:border-red-300`}>
      <p className="flex items-center justify-between text-xs font-semibold uppercase tracking-[0.12em] text-stone-500">
        {label}
        <IconArrowRight width={16} height={16} className="text-stone-400 transition-transform group-hover:translate-x-0.5 group-hover:text-red-700" />
      </p>
      <p className={`mt-1.5 text-xl font-bold ${tone}`}>{value}</p>
      {detail && <p className="mt-0.5 text-sm text-stone-600">{detail}</p>}
    </Link>
  );
}

/**
 * Tổng quan CMS (bước 48): những gì cần để quản trị website, việc cần làm trước, ít dùng thì gấp lại.
 * Đầu trang: 3 ô tình trạng (quán hôm nay · thực đơn · bài viết) → đơn online (chỉ khi đang nhận đơn / còn đơn) →
 * việc nên làm → trang chủ + món đang hết → bài cần xử lý / ngày đặc biệt → hoạt động gần đây (gấp sẵn).
 */
export default async function DashboardPage() {
  const user = await requireUser();
  const d = await getDashboard(user);
  const isAdmin = user.role === "ADMIN";
  const pending = d.checklist?.filter((c) => !c.done) ?? [];
  const showOrders = d.orderingOn || d.orders.waiting + d.orders.inProgress > 0;

  const shortcuts = [
    { href: "/admin/content/new", label: "Viết tin / khuyến mãi", Icon: IconNews },
    { href: "/admin/menu/items/new", label: "Thêm món", Icon: IconBowl },
    { href: "/admin/media", label: "Tải ảnh", Icon: IconImage },
    ...(isAdmin
      ? [
          { href: "/admin/homepage", label: "Sửa trang chủ", Icon: IconLayout },
          { href: "/admin/settings/branch", label: "Giờ mở cửa & ngày nghỉ", Icon: IconClock },
        ]
      : []),
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-stone-900">Chào {user.name}</h1>
          <p className="mt-1 text-sm text-stone-600">{formatShopDate(d.today, "vi")}</p>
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

      <div className="grid gap-3 sm:grid-cols-3">
        <StatusTile
          id="hours"
          href={isAdmin ? "/admin/settings/branch" : "/admin"}
          label="Quán hôm nay"
          tone={d.hours?.isOpen ? "text-emerald-700" : "text-stone-700"}
          value={d.hours ? (d.hours.isOpen ? "Đang mở cửa" : "Đang đóng cửa") : "Chưa có giờ"}
          detail={
            d.hours ? (
              <>
                {describeInterval(d.hours.today, "vi")}
                {d.hours.special?.noteVi ? ` · ${d.hours.special.noteVi}` : ""}
              </>
            ) : undefined
          }
        />
        <StatusTile
          id="menu"
          href="/admin/menu"
          label="Thực đơn"
          value={
            <>
              {d.menu.selling} <span className="text-base font-medium text-stone-600">món đang bán</span>
            </>
          }
          detail={
            d.menu.soldOut > 0 ? (
              <span className="font-medium text-amber-700">{d.menu.soldOut} món đang “Hết món”</span>
            ) : d.menu.hidden > 0 ? (
              `${d.menu.hidden} món đang ẩn`
            ) : (
              "Không có món nào hết"
            )
          }
        />
        <StatusTile
          id="posts"
          href="/admin/content"
          label="Bài viết"
          value={
            d.drafts.length + d.scheduled.length > 0 ? (
              <>
                {d.drafts.length} <span className="text-base font-medium text-stone-600">nháp</span> · {d.scheduled.length}{" "}
                <span className="text-base font-medium text-stone-600">hẹn giờ</span>
              </>
            ) : (
              "Không có bài chờ"
            )
          }
          detail={d.endingOffers.length > 0 ? <span className="font-medium text-amber-700">{d.endingOffers.length} khuyến mãi sắp hết hạn</span> : "Đăng tin để khách quay lại"}
        />
      </div>

      <nav aria-label="Lối tắt" className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 md:mx-0 md:flex-wrap md:px-0">
        {shortcuts.map(({ href, label, Icon }) => (
          <Link
            key={href}
            href={href}
            className="inline-flex min-h-11 shrink-0 items-center gap-2 rounded-lg bg-white px-4 text-sm font-medium text-stone-800 ring-1 ring-stone-300 transition-colors hover:text-red-700 hover:ring-red-300"
          >
            <Icon width={18} height={18} className="text-stone-500" />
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

      {d.checklist && pending.length > 0 && (
        <Card id="todo" title={`Việc nên làm (${pending.length})`}>
          <div className="mb-3 flex items-center gap-3 text-xs text-stone-600">
            <div
              role="progressbar"
              aria-label="Tiến độ hoàn thiện website"
              aria-valuemin={0}
              aria-valuemax={d.checklist.length}
              aria-valuenow={d.checklist.length - pending.length}
              className="h-2 flex-1 overflow-hidden rounded-full bg-stone-100"
            >
              <div
                className="h-full rounded-full bg-emerald-600"
                style={{ width: `${Math.round(((d.checklist.length - pending.length) / d.checklist.length) * 100)}%` }}
              />
            </div>
            <span className="tabular-nums">
              {d.checklist.length - pending.length}/{d.checklist.length}
            </span>
          </div>
          <ul className="divide-y divide-stone-100">
            {pending.map((c) => (
              <li key={c.label} data-done="false">
                <Link href={c.href} className="flex min-h-11 items-center gap-3 py-1.5 text-sm text-stone-900 hover:text-red-700">
                  <span aria-hidden="true" className="inline-flex size-5 shrink-0 rounded-full border border-stone-400" />
                  <span className="min-w-0 flex-1 break-words">{c.label}</span>
                  <IconArrowRight width={16} height={16} className="shrink-0 text-stone-400" />
                  <span className="sr-only">(chưa xong)</span>
                </Link>
              </li>
            ))}
          </ul>
        </Card>
      )}

      <div className="grid gap-4 md:grid-cols-2">
        {d.homepage && (
          <Card id="homepage" title="Trang chủ" action={<Link href="/admin/homepage" className={linkClass}>Sửa</Link>}>
            <ul className="space-y-2.5 text-sm">
              <HealthRow ok={d.homepage.bowlReady} href="/admin/homepage">
                Giải phẫu tô phở: {d.homepage.bowlReady ? `${d.homepage.bowlParts} điểm chạm` : "chưa lưu – trang chủ đang hiện danh sách món"}
              </HealthRow>
              <HealthRow ok={d.homepage.moments > 0 && d.homepage.momentsWithoutImage === 0} warn={d.homepage.moments > 0} href="/admin/homepage/behind">
                Đằng sau mỗi tô phở:{" "}
                {d.homepage.moments === 0
                  ? "chưa lưu – trang chủ đang hiện Câu chuyện"
                  : `${d.homepage.moments} khoảnh khắc${d.homepage.momentsWithoutImage ? `, ${d.homepage.momentsWithoutImage} chưa có ảnh` : ""}`}
              </HealthRow>
              <HealthRow ok={d.homepage.hasReviewLink} href="/admin/settings/site">
                Nút đánh giá Google: {d.homepage.hasReviewLink ? "đang hiện" : "chưa có link"}
              </HealthRow>
            </ul>
          </Card>
        )}

        <Card id="soldout" title="Món đang hết" action={<Link href="/admin/menu" className={linkClass}>Thực đơn</Link>}>
          {d.soldOutItems.length === 0 ? (
            <Empty>Không có món nào đang “Hết món”.</Empty>
          ) : (
            <>
              <ul className="flex flex-wrap gap-2">
                {d.soldOutItems.map((item) => (
                  <li key={item.id}>
                    <Link
                      href={`/admin/menu/items/${item.id}`}
                      className="inline-flex min-h-10 items-center rounded-full bg-amber-50 px-3 text-sm font-medium text-amber-900 ring-1 ring-amber-200 hover:ring-amber-400"
                    >
                      {item.nameVi}
                    </Link>
                  </li>
                ))}
              </ul>
              <p className="mt-3 text-xs text-stone-500">Nhớ bật lại khi có hàng – khách thấy nhãn “Hết món” trên website.</p>
            </>
          )}
        </Card>

        <Card id="posts-todo" title="Bài viết cần xử lý" action={<Link href="/admin/content" className={linkClass}>Tất cả bài</Link>}>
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

        <Card id="special" title="Ngày đặc biệt sắp tới" action={isAdmin ? <Link href="/admin/settings/branch" className={linkClass}>Sửa giờ</Link> : undefined}>
          {d.upcomingSpecial.length === 0 ? (
            <Empty>Không có ngày nghỉ hay đổi giờ nào trong 30 ngày tới.</Empty>
          ) : (
            <ul className="space-y-1 text-sm text-stone-700">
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
        </Card>
      </div>

      {isAdmin && (
        <Panel title="Hoạt động gần đây" description="Ai đã sửa gì trên CMS.">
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
          <Link href="/admin/audit" className={linkClass}>
            Xem toàn bộ nhật ký →
          </Link>
        </Panel>
      )}
    </div>
  );
}

function HealthRow({ ok, warn = false, href, children }: { ok: boolean; warn?: boolean; href: string; children: ReactNode }) {
  const tone = ok ? "bg-emerald-600 text-white" : warn ? "bg-amber-400 text-amber-950" : "border border-stone-400 text-transparent";
  return (
    <li>
      <Link href={href} className="flex min-h-11 items-center gap-3 text-stone-900 hover:text-red-700">
        <span aria-hidden="true" className={`inline-flex size-5 shrink-0 items-center justify-center rounded-full text-xs font-bold ${tone}`}>
          {ok ? "✓" : warn ? "!" : ""}
        </span>
        <span className="min-w-0 flex-1">{children}</span>
        <span className="sr-only">{ok ? "(ổn)" : "(cần xem)"}</span>
      </Link>
    </li>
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
