import { fold } from "./fold";

type SearchableDish = { nameVi: string; nameEn: string | null; descriptionVi: string; descriptionEn: string | null };

/** Chuỗi để ô tìm món so khớp: tên VI + EN + mô tả, bỏ dấu (xem `MenuSearch`). */
export function menuSearchText(item: SearchableDish): string {
  return fold([item.nameVi, item.nameEn, item.descriptionVi, item.descriptionEn].filter(Boolean).join(" "));
}
