/**
 * Thành phần chính đọc từ tên món tiếng Việt cho bảng thông số trên trang Thực đơn:
 * "Phở Tái Gân" → ["Tái", "Gân"], "Súp Tủy Tái Trứng Hàu" → ["Tủy", "Tái", "Trứng", "Hàu"].
 * Chỉ đọc tên bắt đầu bằng "Phở " / "Súp "; gặp từ không có trong danh sách (vd. "Phở nhỏ") → trả rỗng,
 * không đoán bừa. Món mới có loại thịt mới → thêm vào `PARTS` (từ dài đặt trước từ ngắn cùng tiền tố).
 */
const PARTS = [
  "Tái Lăn",
  "Thập Cẩm",
  "Bắp Hoa",
  "Gù Hoa",
  "Lõi Rùa",
  "Kê Chim",
  "Tái",
  "Nạm",
  "Gầu",
  "Gân",
  "Viên",
  "Bắp",
  "Gù",
  "Lõi",
  "Tủy",
  "Trứng",
  "Sườn",
  "Hàu",
  "Óc",
].map((part) => part.normalize("NFC"));

export function dishParts(nameVi: string): string[] {
  const match = /^(Phở|Súp)\s+(.+)$/iu.exec(nameVi.normalize("NFC").trim());
  if (!match) return [];
  let rest = match[2];
  const parts: string[] = [];
  while (rest) {
    const lower = rest.toLowerCase();
    const hit = PARTS.find(
      (part) => lower.startsWith(part.toLowerCase()) && (rest.length === part.length || rest[part.length] === " "),
    );
    if (!hit) return [];
    parts.push(hit);
    rest = rest.slice(hit.length).trim();
  }
  return parts;
}
