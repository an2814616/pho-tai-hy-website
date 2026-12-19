"use client";

import { useEffect, useState } from "react";
import { orderUi } from "@/lib/order-i18n";
import type { Lang } from "@/lib/i18n";
import { CheckIcon, CopyIcon } from "../icons";

/** Nút chép mã đơn vào bộ nhớ tạm. Báo kết quả qua vùng `aria-live`; tự trở lại sau 2,5 giây. */
export function CopyCodeButton({ code, lang }: { code: string; lang: Lang }) {
  const t = orderUi[lang];
  const [state, setState] = useState<"idle" | "copied" | "failed">("idle");

  useEffect(() => {
    if (state === "idle") return;
    const timer = window.setTimeout(() => setState("idle"), 2500);
    return () => window.clearTimeout(timer);
  }, [state]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setState("copied");
    } catch {
      setState("failed");
    }
  };

  return (
    <span className="inline-flex flex-wrap items-center gap-2">
      <button
        type="button"
        onClick={copy}
        data-copy-code
        className="inline-flex min-h-11 items-center gap-1.5 rounded-sm border border-paper/15 bg-table px-3 text-sm font-medium text-paper transition-colors hover:border-brass-light hover:text-brass-light"
      >
        {state === "copied" ? (
          <CheckIcon width={18} height={18} className="text-brass-light" />
        ) : (
          <CopyIcon width={18} height={18} />
        )}
        {state === "copied" ? t.copied : t.copyCode}
      </button>
      <span aria-live="polite" className={state === "failed" ? "text-sm text-brass-light" : "sr-only"}>
        {state === "copied" ? t.copied : state === "failed" ? t.copyFailed : ""}
      </span>
    </span>
  );
}
