import type { Metadata } from "next";
import { BowlEditor, type BowlEditorInitial } from "@/components/admin/home/BowlEditor";
import { getMediaOptions } from "@/server/dal/admin-media";
import { getAdminBowl, getMenuItemChoices, getMenuItemBySlug } from "@/server/dal/admin-site";
import { DEFAULT_BOWL_PARTS, DEFAULT_BOWL_SLUG, dishKey } from "@/server/home/bowl-default";
import { MAX_BOWL_PARTS } from "@/server/home/schemas";
import { saveBowl } from "./actions";

/** Trang CMS đọc DB + phiên lúc request: cho phép chặn chờ khi chuyển trang. */
export const instant = false;

export const metadata: Metadata = { title: "Trò chơi tô phở" };

/** Chỉ ADMIN (requireRole trong DAL / action). */
export default async function HomepageBowlPage() {
  const [{ site, parts }, images, items] = await Promise.all([getAdminBowl(), getMediaOptions(), getMenuItemChoices()]);
  const choices = items.map((item) => ({
    id: item.id,
    nameVi: item.nameVi,
    price: item.price,
    priceMax: item.priceMax,
    hidden: !item.isActive,
    label: `${item.category.nameVi} · ${item.nameVi}${item.isActive ? "" : " (đang ẩn)"}`,
  }));

  const empty = !site?.bowlImageId && parts.length === 0;
  let initial: BowlEditorInitial = {
    bowlImageId: site?.bowlImageId ?? "",
    bowlTitleVi: site?.bowlTitleVi ?? "",
    bowlTitleEn: site?.bowlTitleEn ?? "",
    bowlIntroVi: site?.bowlIntroVi ?? "",
    bowlIntroEn: site?.bowlIntroEn ?? "",
    bowlItemId: site?.bowlItemId ?? "",
    parts: parts.map((part) => ({
      x: part.x,
      y: part.y,
      nameVi: part.nameVi,
      nameEn: part.nameEn ?? "",
      factVi: part.factVi,
      factEn: part.factEn ?? "",
      menuItemId: part.menuItemId ?? "",
    })),
  };
  let suggested = false;
  if (empty) {
    const sample = await getMenuItemBySlug(DEFAULT_BOWL_SLUG);
    if (sample?.imageId) {
      suggested = true;
      const byName = (name: string | null) =>
        (name && items.find((item) => item.isActive && dishKey(item.nameVi) === dishKey(name))?.id) || "";
      initial = {
        ...initial,
        bowlImageId: sample.imageId,
        bowlItemId: sample.id,
        parts: DEFAULT_BOWL_PARTS.map(({ dishVi, ...part }) => ({ ...part, menuItemId: byName(dishVi) })),
      };
    }
  }

  return (
    <div>
      <h1 className="mb-1 text-2xl font-bold text-stone-900">Trò chơi tô phở</h1>
      <p className="mb-4 text-sm text-stone-600">
        Nút tròn trên trang chủ – khách chạm để khám phá từng phần của tô phở. Không bắt buộc sửa gì ở đây.
      </p>
      <BowlEditor action={saveBowl} initial={initial} images={images} items={choices} maxParts={MAX_BOWL_PARTS} suggested={suggested} />
    </div>
  );
}

