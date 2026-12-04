"use client";

import { useState } from "react";

/** Hiện mật khẩu tạm **một lần**: tải lại trang là mất. Có nút chép. */
export function SecretBox({ label, secret }: { label: string; secret: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <div role="status" className="rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm text-amber-950">
      <p className="font-medium">{label}</p>
      <div className="mt-2 flex flex-wrap items-center gap-2">
        <code data-secret="true" className="select-all rounded bg-white px-3 py-1.5 font-mono text-base tracking-wide text-stone-900">
          {secret}
        </code>
        <button
          type="button"
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(secret);
              setCopied(true);
            } catch {
              setCopied(false);
            }
          }}
          className="rounded-lg border border-amber-300 bg-white px-3 py-1.5 font-medium hover:bg-amber-100"
        >
          {copied ? "Đã chép" : "Chép"}
        </button>
      </div>
      <p className="mt-2 text-xs text-amber-900">
        Chỉ hiện một lần. Gửi riêng cho người dùng (gặp trực tiếp hoặc tin nhắn riêng); họ nên đổi ngay ở trang “Tài khoản của tôi”.
      </p>
    </div>
  );
}
