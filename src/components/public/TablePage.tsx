import type { ReactNode } from "react";
import { AniseField } from "./AniseField";

/**
 * "Tờ giấy trên mặt bàn" – bố cục chung của các trang công khai (trừ trang chủ và Thực đơn đã có cuốn sách riêng):
 * nền gỗ sẫm `.menu-table` trải hết bề ngang (hoa hồi trôi nhẹ – `AniseField`), nội dung nằm trong một tờ giấy kem `PaperSheet`.
 * Nội dung bên trong tờ giấy vẫn ở trên nền kem nên các component cũ giữ nguyên màu.
 * Điện thoại: mép bàn chỉ 8px mỗi bên để tờ giấy không làm nội dung hẹp đi nhiều.
 */
export function TableSurface({ children }: { children: ReactNode }) {
  return (
    <div className="menu-table relative">
      <AniseField />
      {/* `relative` để nội dung nằm trên lớp hoa hồi (không z-index → tab dính bên trong vẫn hoạt động như cũ). */}
      <div className="relative mx-auto max-w-6xl px-2 pb-14 sm:px-4 md:px-6 md:pb-20">{children}</div>
    </div>
  );
}

/**
 * Tờ giấy kem có mép giấy xếp chồng + bóng đổ (cùng kiểu cuốn thực đơn – `.paper-sheet` trong globals.css).
 * `tone="deep"`: giấy kem đậm (như giấy cũ) – để hai tờ đặt cạnh nhau ở trang chủ khác nhau.
 * Hoạ tiết trang trí tràn ra ngoài bị cắt ở mép tờ giấy bằng `overflow-clip` (không phải `overflow-hidden` –
 * cái đó biến tờ giấy thành vùng cuộn và làm hỏng các phần tử `sticky` bên trong).
 */
export function PaperSheet({ children, tone = "paper" }: { children: ReactNode; tone?: "paper" | "deep" }) {
  return (
    <div
      className={`paper-sheet paper-grain relative overflow-clip rounded-lg px-4 py-7 text-ink md:px-10 md:py-12 ${
        tone === "deep" ? "bg-paper-deep" : "bg-paper"
      }`}
    >
      {children}
    </div>
  );
}
