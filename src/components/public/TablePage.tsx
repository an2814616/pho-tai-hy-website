import type { ReactNode } from "react";
import { AniseField } from "./AniseField";

/**
 * Bố cục chung của các trang công khai: nền gỗ sẫm `.menu-table` trải hết bề ngang (hoa hồi trôi nhẹ – `AniseField`),
 * cùng nền với trang chủ.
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

/** Vùng nội dung đặt thẳng trên nền gỗ sẫm. `overflow-clip` (không phải `hidden`) để phần tử `sticky` bên trong vẫn dính. */
export function PageBody({ children }: { children: ReactNode }) {
  return <div className="relative overflow-clip px-2 py-7 text-paper md:px-0 md:py-12">{children}</div>;
}
