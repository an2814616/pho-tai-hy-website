/** Nút bật/tắt nhanh một nhãn của món (form gửi Server Action, chạy cả khi chưa tải JS). */
export function FlagToggle({
  action,
  on,
  onLabel,
  offLabel,
  itemName,
}: {
  action: () => Promise<void>;
  on: boolean;
  onLabel: string;
  offLabel: string;
  itemName: string;
}) {
  return (
    <form action={action}>
      <button
        type="submit"
        aria-pressed={on}
        aria-label={`${itemName}: ${on ? onLabel : offLabel} (bấm để đổi)`}
        className={`rounded-full px-3 py-1 text-xs font-semibold ${
          on
            ? "bg-emerald-100 text-emerald-800 hover:bg-emerald-200"
            : "bg-stone-200 text-stone-700 hover:bg-stone-300"
        }`}
      >
        {on ? onLabel : offLabel}
      </button>
    </form>
  );
}
