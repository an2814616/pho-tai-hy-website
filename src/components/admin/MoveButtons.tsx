/** Nút ▲▼ đổi thứ tự (form gửi Server Action, chạy cả khi chưa tải JS). */
export function MoveButtons({
  moveUp,
  moveDown,
  isFirst,
  isLast,
  label,
}: {
  moveUp: () => Promise<void>;
  moveDown: () => Promise<void>;
  isFirst: boolean;
  isLast: boolean;
  label: string;
}) {
  const buttonClass =
    "flex h-9 w-9 items-center justify-center rounded-lg border border-stone-200 bg-white text-stone-700 hover:bg-stone-100 disabled:opacity-30";
  return (
    <div className="flex gap-1">
      <form action={moveUp}>
        <button type="submit" disabled={isFirst} aria-label={`Đưa ${label} lên`} className={buttonClass}>
          ▲
        </button>
      </form>
      <form action={moveDown}>
        <button type="submit" disabled={isLast} aria-label={`Đưa ${label} xuống`} className={buttonClass}>
          ▼
        </button>
      </form>
    </div>
  );
}
