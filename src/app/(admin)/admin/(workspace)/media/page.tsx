import type { Metadata } from "next";
import { DeleteForm } from "@/components/admin/DeleteForm";
import { AltForm } from "@/components/admin/media/AltForm";
import { BulkUploader } from "@/components/admin/media/BulkUploader";
import { mediaUrl } from "@/lib/media";
import { requireUser } from "@/server/auth/session";
import { getAdminMedia } from "@/server/dal/admin-media";
import { deleteMedia, updateMediaAlt, uploadMediaItem } from "./actions";

/** Trang CMS đọc DB + phiên lúc request: cho phép chặn chờ khi chuyển trang. */
export const instant = false;

export const metadata: Metadata = { title: "Thư viện ảnh" };

function formatKb(bytes: number): string {
  return `${Math.round(bytes / 1024).toLocaleString("vi-VN")} KB`;
}

export default async function MediaPage() {
  const [user, assets] = await Promise.all([requireUser(), getAdminMedia()]);
  const missingAlt = assets.filter((asset) => !asset.altVi.trim()).length;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-stone-900">Thư viện ảnh</h1>
        <p className="text-sm text-stone-500">
          {assets.length} ảnh. Ảnh được tự nén sang WebP (3 cỡ) và xoá thông tin vị trí/EXIF.
        </p>
        {missingAlt > 0 && (
          <p data-missing-alt className="mt-2 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-900">
            {missingAlt} ảnh chưa có chú thích. Bấm “Sửa” ở ảnh có nhãn “Chưa có chú thích” để điền trước khi dùng trên
            website – giúp Google và người khiếm thị hiểu ảnh.
          </p>
        )}
      </div>

      <BulkUploader action={uploadMediaItem} />

      {assets.length === 0 ? (
        <p className="text-stone-500">Chưa có ảnh nào.</p>
      ) : (
        <ul className="grid grid-cols-2 items-start gap-3 sm:gap-4 lg:grid-cols-3">
          {assets.map((asset) => (
            <li
              key={asset.id}
              data-media-card
              className="flex flex-col overflow-hidden rounded-xl border border-stone-200 bg-white"
            >
              {/* eslint-disable-next-line @next/next/no-img-element -- ảnh đã được nén sẵn bằng sharp, phục vụ qua /media */}
              <img
                src={mediaUrl(asset.storageKey, asset.widths[0])}
                alt={asset.altVi || asset.originalName}
                width={400}
                height={300}
                loading="lazy"
                className="aspect-[4/3] w-full bg-stone-100 object-cover"
              />
              <div className="flex flex-1 flex-col gap-2 p-2.5 sm:p-3">
                <div className="text-xs text-stone-500">
                  <p className="truncate font-medium text-stone-800" title={asset.originalName}>
                    {asset.altVi || asset.originalName}
                  </p>
                  <p className="line-clamp-2">
                    {[
                      asset._count.menuItems > 0 ? `${asset._count.menuItems} món đang dùng` : "",
                      asset._count.postCovers > 0 ? `${asset._count.postCovers} bài viết` : "",
                      asset._count.heroFor + asset._count.storyFor + asset._count.pageBanners + asset._count.heroSlides > 0 ? "dùng trên website" : "",
                    ]
                      .filter(Boolean)
                      .join(" · ") || "chưa dùng"}
                  </p>
                  {!asset.altVi.trim() && (
                    <p className="mt-1 inline-block rounded-full bg-amber-50 px-2 py-0.5 font-medium text-amber-900 ring-1 ring-amber-200">
                      Chưa có chú thích
                    </p>
                  )}
                </div>
                {/* Sửa chú thích / xoá: thu gọn để lưới ảnh 2 cột vẫn gọn trên điện thoại. */}
                <details data-media-edit className="group mt-auto">
                  <summary className="flex min-h-11 cursor-pointer list-none items-center justify-center rounded-lg text-sm font-medium text-red-700 ring-1 ring-stone-200 hover:bg-red-50 group-open:mb-2 marker:hidden">
                    <span className="group-open:hidden">Sửa</span>
                    <span className="hidden group-open:inline">Đóng</span>
                  </summary>
                  <div className="space-y-3">
                    <p className="break-all text-xs text-stone-500">
                      {asset.originalName} · {asset.width}×{asset.height} · {formatKb(asset.sizeBytes)}
                    </p>
                    <AltForm action={updateMediaAlt} id={asset.id} altVi={asset.altVi} altEn={asset.altEn ?? ""} />
                    {user.role === "ADMIN" &&
                      asset._count.menuItems + asset._count.heroFor + asset._count.storyFor + asset._count.pageBanners + asset._count.heroSlides + asset._count.postCovers === 0 && (
                        <DeleteForm
                          action={deleteMedia}
                          id={asset.id}
                          confirmText={`Xoá ảnh "${asset.originalName}"? Không thể hoàn tác.`}
                          label="Xoá ảnh"
                        />
                      )}
                  </div>
                </details>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
