/** Nút bật/tắt nhanh một nhãn của món (form gửi Server Action, chạy cả khi chưa tải JS). */
export function FlagToggle({
  action,
  on,
  onLabel,
  offLabel,
  itemName,
  offTone = "neutral",
}: {
  action: () => Promise<void>;
  on: boolean;
  onLabel: string;
  offLabel: string;
  itemName: string;
  /** "warning": trạng thái tắt cần chú ý (vd. Hết món) */
  offTone?: "neutral" | "warning";
}) {
  const tone = on
    ? "bg-emerald-50 text-emerald-800 ring-emerald-200 hover:bg-emerald-100"
    : offTone === "warning"
      ? "bg-amber-50 text-amber-900 ring-amber-300 hover:bg-amber-100"
      : "bg-stone-100 text-stone-600 ring-stone-200 hover:bg-stone-200";
  const dot = on ? "bg-emerald-600" : offTone === "warning" ? "bg-amber-600" : "bg-stone-400";
  return (
    <form action={action}>
      <button
        type="submit"
        aria-pressed={on}
        aria-label={`${itemName}: ${on ? onLabel : offLabel} (bấm để đổi)`}
        className={`inline-flex min-h-11 items-center gap-1.5 rounded-full px-3 text-xs font-semibold ring-1 transition-colors sm:min-h-9 ${tone}`}
      >
        <span aria-hidden="true" className={`size-1.5 rounded-full ${dot}`} />
        {on ? onLabel : offLabel}
      </button>
    </form>
  );
}
