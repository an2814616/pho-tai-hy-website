"use client";

import { useId, useRef, type ReactNode } from "react";

/**
 * Nút gửi form có hộp xác nhận riêng của CMS – thay `window.confirm` (hộp xám của trình duyệt).
 * Dùng `<dialog>` gốc: `showModal()` tự khoá nền, giữ focus trong hộp, Esc để đóng, trình đọc màn hình đọc được.
 * Bấm xác nhận → `form.requestSubmit()` (chạy Server Action như bấm nút gửi thường).
 * Điện thoại: hộp trượt lên từ đáy; từ `sm`: hộp giữa màn hình.
 */
export function ConfirmSubmitButton({
  message,
  title,
  description,
  confirmLabel,
  tone = "danger",
  disabled,
  className,
  children,
}: {
  /** Câu hỏi đầy đủ, vd. `Xoá món "Phở Tái"? Không thể hoàn tác.` – phần đến dấu "?" làm tiêu đề, phần sau làm giải thích. */
  message?: string;
  title?: string;
  description?: string;
  confirmLabel: string;
  tone?: "danger" | "primary";
  disabled?: boolean;
  className: string;
  children: ReactNode;
}) {
  const id = useId();
  const trigger = useRef<HTMLButtonElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const cancel = useRef<HTMLButtonElement>(null);
  const split = message ? splitMessage(message) : { title: "", description: "" };
  const heading = title ?? split.title;
  const body = description ?? split.description;

  const open = () => {
    dialog.current?.showModal();
    cancel.current?.focus(); // mặc định vào "Huỷ" – tránh lỡ tay Enter là xoá
  };
  const close = () => dialog.current?.close();
  const confirm = () => {
    close();
    trigger.current?.form?.requestSubmit();
  };

  return (
    <>
      <button ref={trigger} type="button" onClick={open} disabled={disabled} className={className} aria-haspopup="dialog">
        {children}
      </button>
      <dialog
        ref={dialog}
        aria-labelledby={`${id}-title`}
        aria-describedby={body ? `${id}-desc` : undefined}
        data-confirm-dialog
        // Bấm ra vùng tối bên ngoài (chính phần tử dialog) → đóng.
        onClick={(event) => {
          if (event.target === event.currentTarget) close();
        }}
        className="fixed inset-x-0 bottom-0 top-auto m-0 w-full max-w-none rounded-t-2xl bg-white p-0 text-stone-900 shadow-xl backdrop:bg-stone-900/50 backdrop:backdrop-blur-[2px] sm:inset-0 sm:m-auto sm:h-fit sm:max-w-md sm:rounded-2xl"
      >
        <div className="p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] sm:p-6">
          <div className="flex gap-4">
            <span
              aria-hidden="true"
              className={`flex size-10 shrink-0 items-center justify-center rounded-full ${
                tone === "danger" ? "bg-red-50 text-red-700" : "bg-stone-100 text-stone-700"
              }`}
            >
              <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round">
                {tone === "danger" ? (
                  <>
                    <path d="M12 4 2.8 19.5h18.4Z" />
                    <path d="M12 10v4.5M12 17.2v.1" />
                  </>
                ) : (
                  <>
                    <circle cx="12" cy="12" r="8.5" />
                    <path d="M12 11v5M12 8v.1" />
                  </>
                )}
              </svg>
            </span>
            <div className="min-w-0 pt-1.5">
              <h2 id={`${id}-title`} className="font-display text-lg font-semibold leading-snug">
                {heading}
              </h2>
              {body && (
                <p id={`${id}-desc`} className="mt-1.5 text-sm leading-relaxed text-stone-600">
                  {body}
                </p>
              )}
            </div>
          </div>
          <div className="mt-6 grid grid-cols-2 gap-3 sm:flex sm:justify-end">
            <button
              ref={cancel}
              type="button"
              onClick={close}
              className="inline-flex min-h-11 items-center justify-center rounded-lg bg-white px-4 text-sm font-semibold text-stone-800 ring-1 ring-stone-300 hover:bg-stone-50"
            >
              Huỷ
            </button>
            <button
              type="button"
              onClick={confirm}
              data-confirm
              className={`inline-flex min-h-11 items-center justify-center rounded-lg px-4 text-sm font-semibold text-white ${
                tone === "danger" ? "bg-red-700 hover:bg-red-800" : "bg-stone-900 hover:bg-stone-800"
              }`}
            >
              {confirmLabel}
            </button>
          </div>
        </div>
      </dialog>
    </>
  );
}

/** "Xoá món "A"? Không thể hoàn tác." → tiêu đề "Xoá món "A"?" + giải thích "Không thể hoàn tác." */
function splitMessage(message: string): { title: string; description: string } {
  const at = message.indexOf("?");
  if (at === -1 || at === message.length - 1) return { title: message, description: "" };
  return { title: message.slice(0, at + 1).trim(), description: message.slice(at + 1).trim() };
}
