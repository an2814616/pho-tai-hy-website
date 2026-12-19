import type { Lang } from "@/lib/i18n";
import { orderUi } from "@/lib/order-i18n";
import { CheckIcon } from "../icons";

type ActiveStatus = "NEW" | "PREPARING" | "DELIVERING" | "COMPLETED";

/**
 * Thanh tiến trình đơn cho khách: Đã gửi → Đang nấu → (Đang giao – chỉ đơn giao) → Hoàn tất.
 * Đơn đã huỷ không dùng thanh này. Trạng thái không chỉ dựa vào màu: có dấu tích + chữ ẩn cho trình đọc màn hình.
 */
export function OrderProgress({
  status,
  fulfillment,
  lang,
}: {
  status: ActiveStatus;
  fulfillment: "PICKUP" | "DELIVERY";
  lang: Lang;
}) {
  const t = orderUi[lang];
  const steps: { status: ActiveStatus; label: string }[] = [
    { status: "NEW", label: t.stepSent },
    { status: "PREPARING", label: t.stepPreparing },
    ...(fulfillment === "DELIVERY" ? [{ status: "DELIVERING" as const, label: t.stepDelivering }] : []),
    { status: "COMPLETED", label: t.stepCompleted },
  ];
  // Đơn mang về không qua "Đang giao"; nếu dữ liệu lệch thì coi như bước Đang nấu.
  const found = steps.findIndex((step) => step.status === status);
  const current = found === -1 ? 1 : found;
  const finished = status === "COMPLETED";

  return (
    <ol aria-label={t.progressLabel} className="flex" data-order-progress>
      {steps.map((step, index) => {
        const done = index < current || finished;
        const isCurrent = index === current && !finished;
        return (
          <li
            key={step.status}
            aria-current={isCurrent ? "step" : undefined}
            data-step={step.status}
            data-state={done ? "done" : isCurrent ? "current" : "todo"}
            className="relative flex flex-1 flex-col items-center text-center"
          >
            {/* Đường nối với bước trước */}
            {index > 0 && (
              <span
                aria-hidden="true"
                className={`absolute right-1/2 top-4 h-0.5 w-full -translate-y-1/2 ${
                  done || isCurrent ? "bg-brand" : "bg-paper/15"
                }`}
              />
            )}
            <span
              aria-hidden="true"
              className={`relative z-10 flex size-8 items-center justify-center rounded-full text-sm font-semibold tabular-nums ${
                done
                  ? "bg-brand text-paper"
                  : isCurrent
                    ? "bg-card text-brass-light shadow-card ring-2 ring-brass-light"
                    : "bg-table text-paper/75 ring-1 ring-paper/15"
              }`}
            >
              {done ? <CheckIcon width={16} height={16} strokeWidth={2.25} /> : index + 1}
              {isCurrent && (
                <span className="absolute inset-0 animate-ping rounded-full ring-2 ring-brass-light/40 motion-reduce:hidden" />
              )}
            </span>
            <span
              className={`mt-2 px-1 text-xs leading-tight sm:text-sm ${
                isCurrent ? "font-semibold text-brass-light" : done ? "text-paper" : "text-paper/75"
              }`}
            >
              {step.label}
              <span className="sr-only">
                {" – "}
                {done ? t.stepDone : isCurrent ? t.stepCurrent : ""}
              </span>
            </span>
          </li>
        );
      })}
    </ol>
  );
}
