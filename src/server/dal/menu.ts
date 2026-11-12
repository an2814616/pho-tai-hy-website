import { io } from "next/cache";
import { db } from "@/server/db";

export type PublicMenuItem = {
  id: string;
  slug: string;
  nameVi: string;
  nameEn: string | null;
  descriptionVi: string;
  descriptionEn: string | null;
  price: number;
  isAvailable: boolean;
  isFeatured: boolean;
};

export type PublicMenuCategory = {
  id: string;
  slug: string;
  nameVi: string;
  nameEn: string | null;
  items: PublicMenuItem[];
};

/**
 * Thực đơn công khai: danh mục đang hiển thị, kèm món theo thứ tự.
 * Danh mục không có món bị bỏ qua. Món hết hàng vẫn hiện (gắn nhãn "Hết món").
 * Đọc lúc có request (`io()`), nên phải gọi bên trong `<Suspense>`.
 */
export async function getPublicMenu(): Promise<PublicMenuCategory[]> {
  await io();
  const categories = await db.menuCategory.findMany({
    where: { isActive: true },
    orderBy: [{ displayOrder: "asc" }, { nameVi: "asc" }],
    select: {
      id: true,
      slug: true,
      nameVi: true,
      nameEn: true,
      items: {
        orderBy: [{ displayOrder: "asc" }, { nameVi: "asc" }],
        select: {
          id: true,
          slug: true,
          nameVi: true,
          nameEn: true,
          descriptionVi: true,
          descriptionEn: true,
          price: true,
          isAvailable: true,
          isFeatured: true,
        },
      },
    },
  });
  return categories.filter((category) => category.items.length > 0);
}
