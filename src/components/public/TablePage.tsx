import type { ReactNode } from "react";

/**
 * "Tờ giấy trên mặt bàn" – bố cục chung của các trang công khai (trừ trang chủ và Thực đơn đã có cuốn sách riêng):
 * nền gỗ sẫm `.menu-table` trải hết bề ngang, nội dung nằm trong một tờ giấy kem `PaperSheet`.
 * Nội dung bên trong tờ giấy vẫn ở trên nền kem nên các component cũ giữ nguyên màu.
 * Điện thoại: mép bàn chỉ 8px mỗi bên để tờ giấy không làm nội dung hẹp đi nhiều.
 */
export function TableSurface({ children }: { children: ReactNode }) {
  return (
    <div className="menu-table">
      <div className="mx-auto max-w-6xl px-2 pb-14 sm:px-4 md:px-6 md:pb-20">{children}</div>
    </div>
  );
}

/** Tờ giấy kem có mép giấy xếp chồng + bóng đổ (cùng kiểu cuốn thực đơn – `.paper-sheet` trong globals.css). */
export function PaperSheet({ children }: { children: ReactNode }) {
  return <div className="paper-sheet paper-grain rounded-lg bg-paper px-4 py-7 text-ink md:px-10 md:py-12">{children}</div>;
}
