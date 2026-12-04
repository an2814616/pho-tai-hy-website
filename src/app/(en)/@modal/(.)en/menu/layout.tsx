import { MenuItemSheet } from "@/components/public/MenuItemSheet";
import { ui } from "@/lib/i18n";

/** Khung bảng trượt chung cho mọi món: hiện ngay khi bấm, đổi món thì giữ bảng (xem MenuItemSheet). */
export default function MenuItemSheetLayout({ children }: { children: React.ReactNode }) {
  return <MenuItemSheet closeLabel={ui.en.closeSheet}>{children}</MenuItemSheet>;
}
