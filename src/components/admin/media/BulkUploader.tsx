"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type DragEvent } from "react";
import {
  ACCEPT_ATTR,
  filesFromDrop,
  filesFromInput,
  prepareForUpload,
  PrepareError,
  skipReason,
  UPLOAD_MAX_BYTES,
  type PickedFile,
  type UploadResult,
} from "@/lib/media-upload";
import { primaryButtonClass, secondaryButtonClass } from "../FormFields";

type Status = "queued" | "preparing" | "uploading" | "uploaded" | "duplicate" | "skipped" | "error";
type Item = { id: number; path: string; file: File; status: Status; message?: string };

/** Số ảnh xử lý song song: nén ảnh sau trên trình duyệt trong lúc ảnh trước đang gửi. */
const CONCURRENCY = 2;

const STATUS_LABEL: Record<Status, string> = {
  queued: "Chờ",
  preparing: "Đang nén",
  uploading: "Đang tải",
  uploaded: "Xong",
  duplicate: "Đã có",
  skipped: "Bỏ qua",
  error: "Lỗi",
};

const STATUS_CLASS: Record<Status, string> = {
  queued: "bg-stone-100 text-stone-600",
  preparing: "bg-amber-50 text-amber-800",
  uploading: "bg-amber-50 text-amber-800",
  uploaded: "bg-emerald-50 text-emerald-800",
  duplicate: "bg-sky-50 text-sky-800",
  skipped: "bg-stone-100 text-stone-600",
  error: "bg-red-50 text-red-800",
};

function formatMb(bytes: number): string {
  return `${(bytes / 1024 / 1024).toLocaleString("vi-VN", { maximumFractionDigits: 1 })} MB`;
}

/**
 * Tải nhiều ảnh / cả thư mục lên Thư viện ảnh: chọn ảnh, chọn thư mục (máy tính) hoặc kéo-thả.
 * Mỗi ảnh gửi riêng qua `uploadMediaItem` (dưới 10MB nhờ thu nhỏ trên trình duyệt), có tiến độ từng ảnh,
 * tải lại danh sách ảnh một lần khi xong cả lô.
 */
export function BulkUploader({ action }: { action: (formData: FormData) => Promise<UploadResult> }) {
  const router = useRouter();
  const [items, setItems] = useState<Item[]>([]);
  const [dragging, setDragging] = useState(false);
  const [busy, setBusy] = useState(false);
  const queue = useRef<Item[]>([]);
  const running = useRef(0);
  const nextId = useRef(1);
  const fileInput = useRef<HTMLInputElement>(null);
  const folderInput = useRef<HTMLInputElement>(null);

  // Đang tải mà đóng/rời trang → hỏi lại.
  useEffect(() => {
    if (!busy) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [busy]);

  function update(id: number, patch: Partial<Item>) {
    setItems((prev) => prev.map((item) => (item.id === id ? { ...item, ...patch } : item)));
  }

  async function run(item: Item) {
    try {
      update(item.id, { status: "preparing", message: undefined });
      const blob = await prepareForUpload(item.file);
      if (blob.size > UPLOAD_MAX_BYTES) throw new PrepareError("Ảnh vẫn lớn hơn 10MB sau khi nén.");
      update(item.id, { status: "uploading" });
      const formData = new FormData();
      formData.append("file", blob, item.file.name);
      formData.append("path", item.path);
      const result = await action(formData);
      update(item.id, { status: result.status, message: result.message });
    } catch (error) {
      update(item.id, {
        status: "error",
        message:
          error instanceof PrepareError ? error.message : "Lỗi mạng hoặc máy chủ – bấm “Thử lại ảnh lỗi”.",
      });
    }
  }

  function pump() {
    while (running.current < CONCURRENCY && queue.current.length > 0) {
      const item = queue.current.shift()!;
      running.current += 1;
      setBusy(true);
      void run(item).finally(() => {
        running.current -= 1;
        if (queue.current.length > 0) {
          pump();
        } else if (running.current === 0) {
          setBusy(false);
          router.refresh();
        }
      });
    }
  }

  function enqueue(picked: PickedFile[]) {
    if (picked.length === 0) return;
    const fresh: Item[] = picked.map(({ file, path }) => {
      const reason = skipReason(file);
      return { id: nextId.current++, path, file, status: reason ? "skipped" : "queued", message: reason ?? undefined };
    });
    setItems((prev) => [...prev, ...fresh]);
    queue.current.push(...fresh.filter((item) => item.status === "queued"));
    pump();
  }

  function retryErrors() {
    const failed = items.filter((item) => item.status === "error");
    setItems((prev) => prev.map((item) => (item.status === "error" ? { ...item, status: "queued", message: undefined } : item)));
    queue.current.push(...failed);
    pump();
  }

  async function onDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setDragging(false);
    enqueue(await filesFromDrop(event.dataTransfer));
  }

  const count = (status: Status) => items.filter((item) => item.status === status).length;
  const toUpload = items.filter((item) => item.status !== "skipped").length;
  const finished = count("uploaded") + count("duplicate") + count("error");
  const errors = count("error");

  return (
    <section className="space-y-4 rounded-xl border border-stone-200 bg-white p-4">
      <h2 className="font-semibold text-stone-900">Tải ảnh lên</h2>

      <div
        onDragOver={(event) => {
          event.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={onDrop}
        data-dropzone
        className={`rounded-xl border-2 border-dashed p-5 text-center transition-colors ${
          dragging ? "border-red-700 bg-red-50" : "border-stone-300 bg-stone-50"
        }`}
      >
        <div className="flex flex-wrap justify-center gap-3">
          <button type="button" onClick={() => fileInput.current?.click()} className={primaryButtonClass}>
            Chọn ảnh
          </button>
          <button
            type="button"
            onClick={() => folderInput.current?.click()}
            className={`${secondaryButtonClass} hidden md:inline-block`}
          >
            Chọn thư mục
          </button>
        </div>
        <p className="mt-3 text-sm text-stone-600">
          <span className="hidden md:inline">hoặc kéo-thả ảnh / cả thư mục vào đây. </span>
          JPEG, PNG, WebP, AVIF, HEIC (iPhone). Ảnh lớn được tự thu nhỏ; ảnh trùng (cùng tên, cùng thư mục) được bỏ
          qua.
        </p>
        <input
          ref={fileInput}
          type="file"
          multiple
          accept={ACCEPT_ATTR}
          className="hidden"
          data-file-input
          onChange={(event) => {
            enqueue(filesFromInput(event.currentTarget.files));
            event.currentTarget.value = "";
          }}
        />
        <input
          ref={(el) => {
            folderInput.current = el;
            el?.setAttribute("webkitdirectory", "");
          }}
          type="file"
          multiple
          className="hidden"
          data-folder-input
          onChange={(event) => {
            enqueue(filesFromInput(event.currentTarget.files));
            event.currentTarget.value = "";
          }}
        />
      </div>

      {items.length > 0 && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p role="status" aria-live="polite" data-upload-summary className="text-sm text-stone-700">
              {busy ? `Đang tải ${finished}/${toUpload} ảnh…` : `Xong ${finished}/${toUpload} ảnh`} ·{" "}
              {count("uploaded")} tải lên · {count("duplicate")} đã có · {count("skipped")} bỏ qua · {errors} lỗi
            </p>
            <div className="flex gap-2">
              {!busy && errors > 0 && (
                <button type="button" onClick={retryErrors} className={primaryButtonClass}>
                  Thử lại ảnh lỗi ({errors})
                </button>
              )}
              {!busy && (
                <button type="button" onClick={() => setItems([])} className={secondaryButtonClass}>
                  Xoá danh sách
                </button>
              )}
            </div>
          </div>
          {busy && toUpload > 0 && (
            <div className="h-2 overflow-hidden rounded-full bg-stone-100" aria-hidden>
              <div className="h-full bg-red-700 transition-all" style={{ width: `${(finished / toUpload) * 100}%` }} />
            </div>
          )}
          <ul className="max-h-80 divide-y divide-stone-100 overflow-y-auto rounded-lg border border-stone-200 text-sm">
            {items.map((item) => (
              <li key={item.id} data-upload-item={item.status} className="flex items-start gap-3 px-3 py-2">
                <span
                  className={`mt-0.5 shrink-0 rounded px-2 py-0.5 text-xs font-medium ${STATUS_CLASS[item.status]}`}
                >
                  {STATUS_LABEL[item.status]}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-stone-800" title={item.path}>
                    {item.path}
                  </p>
                  <p className="text-xs text-stone-500">
                    {formatMb(item.file.size)}
                    {item.message ? ` · ${item.message}` : ""}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
