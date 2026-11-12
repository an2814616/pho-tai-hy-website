import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { describeInterval, formatShopDate, formatShopDateTime, formatShopDay } from "@/lib/hours";
import { requireUser } from "@/server/auth/session";
import { getDashboard } from "@/server/dal/dashboard";
import { POST_TYPE_LABEL } from "@/server/posts/schemas";

/** Trang CMS đọc DB + phiên lúc request: cho phép chặn chờ khi chuyển trang. */
export const instant = false;

export const metadata: Metadata = { title: "Tổng quan" };

function Card({ title, action, children, id }: { title: string; action?: ReactNode; children: ReactNode; id: string }) {
  return (
    <section aria-labelledby={id} data-card={id} className="rounded-xl border border-stone-200 bg-white p-4">
      <div className="mb-3 flex items-baseline justify-between gap-2">
        <h2 id={id} className="font-semibold text-stone-900">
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
    { href: "/admin/content/new", label: "Viết tin / khuyến mãi" },
    { href: "/admin/menu/items/new", label: "Thêm món" },
    { href: "/admin/media", label: "Tải ảnh" },
    ...(isAdmin ? [{ href: "/admin/settings/branch", label: "Giờ mở cửa & ngày nghỉ" }] : []),
  ] as const;

  const pending = d.checklist?.filter((c) => !c.done).length ?? 0;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-stone-900">Chào {user.name}</h1>
        <p className="mt-1 text-sm text-stone-600">{formatShopDate(d.today, "vi")}</p>
      </div>

      <nav aria-label="Lối tắt" className="flex flex-wrap gap-2">
        {shortcuts.map((s) => (
          <Link
            key={s.href}
            href={s.href}
            className="rounded-lg border border-stone-300 bg-white px-4 py-2 text-sm font-medium text-stone-800 hover:border-red-700 hover:text-red-700"
          >
            {s.label}
          </Link>
        ))}
      </nav>

      {d.checklist && pending > 0 && (
        <Card id="launch" title={`Trước khi ra mắt website (còn ${pending} việc)`}>
          <ul className="space-y-2">
            {d.checklist.map((c) => (
              <li key={c.label} data-done={c.done} className="flex items-start gap-3 text-sm">
                <span
                  aria-hidden="true"
                  className={`mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full border text-xs ${
                    c.done ? "border-emerald-600 bg-emerald-600 text-white" : "border-stone-400"
                  }`}
                >
                  {c.done ? "✓" : ""}
                </span>
                {c.done ? (
                  <span className="text-stone-500 line-through">{c.label}</span>
                ) : (
                  <Link href={c.href} className="text-stone-900 underline-offset-4 hover:text-red-700 hover:underline">
                    {c.label}
                  </Link>
                )}
                <span className="sr-only">{c.done ? "(đã xong)" : "(chưa xong)"}</span>
              </li>
            ))}
          </ul>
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
