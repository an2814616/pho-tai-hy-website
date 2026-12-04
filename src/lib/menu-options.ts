/**
 * Tuỳ chọn món – topping / sở thích phục vụ (ADR 0004). Dùng chung trình duyệt (bảng chọn, giỏ) và máy chủ
 * (tạo đơn). Máy chủ luôn tự dựng lại nhóm từ DB rồi gọi `resolveOptions` – không tin dữ liệu client.
 */

export type PublicOption = {
  id: string;
  nameVi: string;
  nameEn: string | null;
  /** Giá cộng thêm cho 1 phần (VNĐ, ≥ 0) */
  price: number;
  isAvailable: boolean;
};

export type PublicOptionGroup = {
  id: string;
  nameVi: string;
  nameEn: string | null;
  /** null = không giới hạn; 1 = chọn một */
  maxSelect: number | null;
  options: PublicOption[];
};

/** Ảnh chụp tuỳ chọn lưu trong đơn (`OrderItem.options`). */
export type OrderOptionSnapshot = { nameVi: string; nameEn: string | null; price: number };

/** Giới hạn số tuỳ chọn trên một dòng giỏ (chống dữ liệu rác). */
export const MAX_OPTIONS_PER_LINE = 20;

/** Bỏ trùng + sắp xếp để cùng một bộ tuỳ chọn luôn ra cùng một khoá dòng giỏ. */
export function normalizeOptionIds(ids: readonly string[] | undefined): string[] {
  return [...new Set(ids ?? [])].sort();
}

/** Khoá dòng giỏ: cùng món + cùng bộ tuỳ chọn = một dòng. Món không tuỳ chọn → khoá là slug (tương thích giỏ cũ). */
export function lineKey(slug: string, options?: readonly string[]): string {
  const ids = normalizeOptionIds(options);
  return ids.length > 0 ? `${slug}|${ids.join(",")}` : slug;
}

/**
 * Kiểm tra bộ tuỳ chọn với các nhóm của món: mỗi id phải thuộc một nhóm, còn bán, mỗi nhóm không vượt `maxSelect`.
 * Hợp lệ → danh sách tuỳ chọn theo thứ tự hiển thị (nhóm rồi lựa chọn); không hợp lệ → `null`.
 */
export function resolveOptions(groups: readonly PublicOptionGroup[], ids: readonly string[]): PublicOption[] | null {
  const wanted = new Set(ids);
  if (wanted.size !== ids.length || wanted.size > MAX_OPTIONS_PER_LINE) return null;
  const picked: PublicOption[] = [];
  for (const group of groups) {
    const inGroup = group.options.filter((option) => wanted.has(option.id));
    if (group.maxSelect !== null && inGroup.length > group.maxSelect) return null;
    for (const option of inGroup) {
      if (!option.isAvailable) return null;
      picked.push(option);
    }
  }
  return picked.length === wanted.size ? picked : null;
}

export function optionsPrice(options: readonly { price: number }[]): number {
  return options.reduce((sum, option) => sum + option.price, 0);
}

/** Nhóm có ít nhất một lựa chọn mới đáng hỏi khách. */
export function hasOptions(groups: readonly PublicOptionGroup[] | undefined): boolean {
  return (groups ?? []).some((group) => group.options.length > 0);
}

/** Đọc `OrderItem.options` (JSON trong DB) an toàn; dữ liệu lạ → bỏ qua. */
export function parseOrderOptions(value: unknown): OrderOptionSnapshot[] {
  if (!Array.isArray(value)) return [];
  return value.filter(
    (o): o is OrderOptionSnapshot =>
      typeof o === "object" &&
      o !== null &&
      typeof (o as OrderOptionSnapshot).nameVi === "string" &&
      ((o as OrderOptionSnapshot).nameEn === null || typeof (o as OrderOptionSnapshot).nameEn === "string") &&
      Number.isInteger((o as OrderOptionSnapshot).price),
  );
}
