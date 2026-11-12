import type { Metadata } from "next";
import Link from "next/link";
import {
  AUDIT_PAGE_SIZE,
  ENTITY_TYPES,
  getAuditActors,
  getAuditLogs,
  parseAuditFilter,
  type AuditFilter,
} from "@/server/dal/audit";

/** Trang CMS đọc DB + phiên lúc request: cho phép chặn chờ khi chuyển trang. */
export const instant = false;

export const metadata: Metadata = { title: "Nhật ký thay đổi" };

const timeFormat = new Intl.DateTimeFormat("vi-VN", {
  timeZone: "Asia/Ho_Chi_Minh",
  dateStyle: "short",
  timeStyle: "medium",
});

const ACTION_STYLE: Record<string, { label: string; className: string }> = {
  CREATE: { label: "Thêm", className: "bg-emerald-100 text-emerald-800" },
  UPDATE: { label: "Sửa", className: "bg-sky-100 text-sky-800" },
  DELETE: { label: "Xoá", className: "bg-red-100 text-red-800" },
  REORDER: { label: "Sắp xếp", className: "bg-stone-200 text-stone-700" },
  SIGN_IN: { label: "Đăng nhập", className: "bg-violet-100 text-violet-800" },
};

function hrefFor(filter: AuditFilter, page: number): string {
  const params = new URLSearchParams();
  if (filter.user) params.set("user", filter.user);
  if (filter.type) params.set("type", filter.type);
  if (page > 1) params.set("page", String(page));
  const query = params.toString();
  return query ? `/admin/audit?${query}` : "/admin/audit";
}

export default async function AuditPage({ searchParams }: PageProps<"/admin/audit">) {
  const filter = parseAuditFilter(await searchParams);
  const [{ rows, total, pageCount }, actors] = await Promise.all([
    getAuditLogs(filter),
    getAuditActors(),
  ]);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-stone-900">Nhật ký thay đổi</h1>
        <p className="text-sm text-stone-500">
          Ai làm gì, lúc nào (giờ Việt Nam). {total} dòng, {AUDIT_PAGE_SIZE} dòng mỗi trang.
        </p>
      </div>

      {/* Form GET thường: lọc chạy cả khi chưa tải JS. */}
      <form method="get" className="flex flex-wrap items-end gap-3 rounded-xl border border-stone-200 bg-white p-3">
        <label className="text-sm">
          <span className="mb-1 block font-medium text-stone-800">Người thực hiện</span>
          <select
            name="user"
            defaultValue={filter.user ?? ""}
            className="rounded-lg border border-stone-300 bg-white px-3 py-2"
          >
            <option value="">Tất cả</option>
            {actors.map((actor) => (
              <option key={actor.userEmail} value={actor.userEmail}>
                {actor.userName} ({actor.userEmail})
              </option>
            ))}
          </select>
        </label>
        <label className="text-sm">
          <span className="mb-1 block font-medium text-stone-800">Loại</span>
          <select
            name="type"
            defaultValue={filter.type ?? ""}
            className="rounded-lg border border-stone-300 bg-white px-3 py-2"
          >
            <option value="">Tất cả</option>
            {Object.entries(ENTITY_TYPES).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </label>
        <button type="submit" className="rounded-lg bg-stone-800 px-4 py-2 text-sm font-medium text-white">
          Lọc
        </button>
        {(filter.user || filter.type) && (
          <Link href="/admin/audit" className="px-2 py-2 text-sm text-stone-600 underline">
            Bỏ lọc
          </Link>
        )}
      </form>

      {rows.length === 0 ? (
        <p className="text-stone-500">Chưa có nhật ký nào.</p>
      ) : (
        <ol className="divide-y divide-stone-100 rounded-xl border border-stone-200 bg-white">
          {rows.map((row) => {
            const style = ACTION_STYLE[row.action] ?? ACTION_STYLE.UPDATE;
            return (
              <li key={row.id} data-audit-row className="space-y-1 px-4 py-3">
                <div className="flex flex-wrap items-center gap-2 text-xs text-stone-500">
                  <time dateTime={row.createdAt.toISOString()}>{timeFormat.format(row.createdAt)}</time>
                  <span>·</span>
                  <span className="font-medium text-stone-700">{row.userName}</span>
                  <span className={`rounded-full px-2 py-0.5 font-semibold ${style.className}`}>
                    {style.label}
                  </span>
                </div>
                <p className="text-sm text-stone-900">{row.summary}</p>
                {row.changes !== null && (
                  <details className="text-xs text-stone-600">
                    <summary className="cursor-pointer select-none">Chi tiết</summary>
                    <pre className="mt-1 overflow-x-auto rounded bg-stone-50 p-2">
                      {JSON.stringify(row.changes, null, 2)}
                    </pre>
                  </details>
                )}
              </li>
            );
          })}
        </ol>
      )}

      {pageCount > 1 && (
        <nav aria-label="Phân trang" className="flex items-center justify-between text-sm">
          {filter.page > 1 ? (
            <Link href={hrefFor(filter, filter.page - 1)} className="font-medium text-red-700">
              ← Mới hơn
            </Link>
          ) : (
            <span />
          )}
          <span className="text-stone-500">
            Trang {filter.page}/{pageCount}
          </span>
          {filter.page < pageCount ? (
            <Link href={hrefFor(filter, filter.page + 1)} className="font-medium text-red-700">
              Cũ hơn →
            </Link>
          ) : (
            <span />
          )}
        </nav>
      )}
    </div>
  );
}
