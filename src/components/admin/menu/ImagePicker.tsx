import Link from "next/link";
import { mediaUrl } from "@/lib/media";

export type ImageOption = {
  id: string;
  storageKey: string;
  widths: number[];
  altVi: string;
  originalName: string;
  width?: number;
  height?: number;
};

/** Chọn ảnh từ thư viện (radio, chạy cả khi chưa tải JS). */
export function ImagePicker({
  images,
  defaultValue,
  error,
  name = "imageId",
  legend = "Ảnh món",
  emptyLabel = "Không có ảnh",
}: {
  images: ImageOption[];
  defaultValue: string;
  error?: string;
  name?: string;
  legend?: string;
  /** Chữ trên ô "không chọn ảnh" (vd. ảnh đầu trang: "Dùng ảnh trang chủ"). */
  emptyLabel?: string;
}) {
  const optionClass =
    "relative block cursor-pointer overflow-hidden rounded-lg border-2 border-transparent bg-stone-100 has-[:checked]:border-red-700 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-red-300";

  return (
    <fieldset>
      <legend className="mb-1 text-sm font-medium text-stone-800">{legend}</legend>
      {images.length === 0 && (
        <p className="mb-2 text-sm text-stone-500">
          Thư viện chưa có ảnh.{" "}
          <Link href="/admin/media" className="font-medium text-red-700 underline">
            Tải ảnh lên
          </Link>{" "}
          rồi quay lại chọn.
        </p>
      )}
      <div className="grid max-h-80 grid-cols-3 gap-2 overflow-y-auto sm:grid-cols-4 md:grid-cols-6">
        <label className={`${optionClass} flex aspect-[4/3] items-center justify-center text-xs text-stone-500`}>
          <input type="radio" name={name} value="" defaultChecked={!defaultValue} className="sr-only" />
          {emptyLabel}
        </label>
        {images.map((image) => (
          <label key={image.id} className={optionClass} title={image.originalName}>
            <input
              type="radio"
              name={name}
              value={image.id}
              defaultChecked={defaultValue === image.id}
              className="sr-only"
            />
            {/* eslint-disable-next-line @next/next/no-img-element -- ảnh nhỏ 400px đã nén sẵn */}
            <img
              src={mediaUrl(image.storageKey, image.widths[0])}
              alt={image.altVi || image.originalName}
              loading="lazy"
              className="aspect-[4/3] w-full object-cover"
            />
          </label>
        ))}
      </div>
      {error && <p className="mt-1 text-sm text-red-700">{error}</p>}
    </fieldset>
  );
}
