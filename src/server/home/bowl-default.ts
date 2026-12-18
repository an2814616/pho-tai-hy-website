/**
 * Bản mặc định của minigame "Giải phẫu tô phở" (19/12/2026): trò chơi tự chạy với ảnh tô Phở Thập Cẩm + 7 điểm chạm này
 * khi CMS chưa lưu gì – chủ quán không phải bấm Lưu. Vị trí ước theo ảnh Phở Thập Cẩm chụp từ trên xuống; gầu (mảng vàng
 * bên phải) và gân (mảng trắng xốp dưới bên trái) đã được chủ quán xác nhận 15/12/2026.
 * Dùng chung cho trang chủ (dal/home) và bản gợi ý trong CMS (/admin/homepage).
 */

/** Món lấy ảnh làm tô phở: slug cũ, hoặc món tên bắt đầu bằng "Phở thập cẩm" (sau khi sắp lại thực đơn). */
export const DEFAULT_BOWL_SLUG = "pho-thap-cam";

export type DefaultBowlPart = {
  x: number;
  y: number;
  nameVi: string;
  nameEn: string;
  factVi: string;
  factEn: string;
  /** Tên món để gắn link "Có trong: …" (so không phân biệt hoa thường); null = không gắn món. */
  dishVi: string | null;
};

export const DEFAULT_BOWL_PARTS: DefaultBowlPart[] = [
  { x: 47, y: 49, nameVi: "Tái", nameEn: "Rare beef", factVi: "Bò tươi thái mỏng, chần bằng nước dùng sôi nên vẫn hồng và mềm.", factEn: "Thin slices of fresh beef, cooked by the boiling broth so they stay pink and tender.", dishVi: "Phở Tái" },
  { x: 32, y: 44, nameVi: "Nạm", nameEn: "Flank", factVi: "Thịt nạm luộc chín, thái mỏng – dai mềm, đậm vị.", factEn: "Simmered flank, thinly sliced – chewy, tender and rich.", dishVi: "Phở Nạm" },
  { x: 66, y: 50, nameVi: "Gầu", nameEn: "Brisket", factVi: "Gầu có lớp mỡ giòn xen thịt, béo ngậy mà không ngấy.", factEn: "Brisket with a crunchy fat layer – rich without being heavy.", dishVi: "Phở Gầu" },
  { x: 35, y: 74, nameVi: "Gân", nameEn: "Tendon", factVi: "Gân bò hầm lâu cho mềm, cắn vào sần sật.", factEn: "Beef tendon slow-cooked until soft, with a pleasant bite.", dishVi: "Phở Gân" },
  { x: 48, y: 22, nameVi: "Bò viên", nameEn: "Beef balls", factVi: "Bò viên dai giòn, chấm tương đen tương ớt là hết ý.", factEn: "Springy beef balls – perfect with hoisin and chilli sauce.", dishVi: "Phở Viên" },
  { x: 54, y: 72, nameVi: "Bánh phở", nameEn: "Rice noodles", factVi: "Sợi bánh phở mềm, trụng nóng ngay trước khi chan nước.", factEn: "Soft rice noodles, blanched right before the broth goes in.", dishVi: null },
  { x: 57, y: 33, nameVi: "Hành", nameEn: "Onions", factVi: "Hành tây thái lát và hành lá tươi cho tô phở thơm dậy.", factEn: "Sliced onion and fresh scallions lift the aroma of the bowl.", dishVi: null },
];

/** So tên món không phân biệt hoa thường / khoảng trắng / cách gõ dấu. */
export function dishKey(name: string): string {
  return name.normalize("NFC").trim().toLowerCase().replace(/\s+/gu, " ");
}

/** Món làm ảnh tô phở: ưu tiên đúng slug, rồi món tên bắt đầu bằng "Phở thập cẩm" (giá thấp trước = tô sành). */
export function pickBowlDish<T extends { slug: string; nameVi: string; price: number }>(items: T[]): T | null {
  const bySlug = items.find((item) => item.slug === DEFAULT_BOWL_SLUG);
  if (bySlug) return bySlug;
  const named = items.filter((item) => dishKey(item.nameVi).startsWith("phở thập cẩm")).sort((a, b) => a.price - b.price);
  return named[0] ?? null;
}
