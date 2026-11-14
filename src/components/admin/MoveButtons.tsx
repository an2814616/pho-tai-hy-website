const Chevron = ({ up }: { up?: boolean }) => (
  <svg viewBox="0 0 24 24" width={16} height={16} fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d={up ? "m6 15 6-6 6 6" : "m6 9 6 6 6-6"} />
  </svg>
);

/** Nút lên / xuống đổi thứ tự (form gửi Server Action, chạy cả khi chưa tải JS). */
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
    "flex size-11 items-center justify-center rounded-md sm:h-8 sm:w-9 border border-stone-200 bg-white text-stone-600 hover:border-stone-300 hover:bg-stone-100 hover:text-stone-900 disabled:pointer-events-none disabled:opacity-30";
  return (
    <div className="flex flex-col gap-0.5">
      <form action={moveUp}>
        <button type="submit" disabled={isFirst} aria-label={`Đưa ${label} lên`} className={buttonClass}>
          <Chevron up />
        </button>
      </form>
      <form action={moveDown}>
        <button type="submit" disabled={isLast} aria-label={`Đưa ${label} xuống`} className={buttonClass}>
          <Chevron />
        </button>
      </form>
    </div>
  );
}
