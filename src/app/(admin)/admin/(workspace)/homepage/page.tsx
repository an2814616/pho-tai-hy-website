import type { Metadata } from "next";
import { BowlEditor, type BowlEditorInitial, type BowlPartDraft } from "@/components/admin/home/BowlEditor";
import { HomepageTabs } from "@/components/admin/home/HomepageTabs";
import { getMediaOptions } from "@/server/dal/admin-media";
import { getAdminBowl, getMenuItemChoices, getMenuItemBySlug } from "@/server/dal/admin-site";
import { MAX_BOWL_PARTS } from "@/server/home/schemas";
import { saveBowl } from "./actions";

/** Trang CMS đọc DB + phiên lúc request: cho phép chặn chờ khi chuyển trang. */
export const instant = false;

export const metadata: Metadata = { title: "Trang chủ – Giải phẫu tô phở" };

/** Món dùng làm bản gợi ý lần đầu (yêu cầu chủ quán 15/12/2026: lấy ảnh tô Phở Thập Cẩm). */
const SUGGESTED_SLUG = "pho-thap-cam";

/**
 * Bản gợi ý vị trí (ước theo ảnh Phở Thập Cẩm chụp từ trên xuống) + câu mô tả chung về từng phần.
 * Chỉ hiện khi chưa lưu gì; chủ quán kiểm tra / sửa rồi Lưu. Vị trí gầu (mảng vàng bên phải) và gân (mảng trắng xốp
 * dưới bên trái) đã được chủ quán xác nhận 15/12/2026.
 */
const SUGGESTED_PARTS: Omit<BowlPartDraft, "menuItemId">[] = [
  { x: 47, y: 49, nameVi: "Tái", nameEn: "Rare beef", factVi: "Bò tươi thái mỏng, chần bằng nước dùng sôi nên vẫn hồng và mềm.", factEn: "Thin slices of fresh beef, cooked by the boiling broth so they stay pink and tender." },
  { x: 32, y: 44, nameVi: "Nạm", nameEn: "Flank", factVi: "Thịt nạm luộc chín, thái mỏng – dai mềm, đậm vị.", factEn: "Simmered flank, thinly sliced – chewy, tender and rich." },
  { x: 66, y: 50, nameVi: "Gầu", nameEn: "Brisket", factVi: "Gầu có lớp mỡ giòn xen thịt, béo ngậy mà không ngấy.", factEn: "Brisket with a crunchy fat layer – rich without being heavy." },
  { x: 35, y: 74, nameVi: "Gân", nameEn: "Tendon", factVi: "Gân bò hầm lâu cho mềm, cắn vào sần sật.", factEn: "Beef tendon slow-cooked until soft, with a pleasant bite." },
  { x: 48, y: 22, nameVi: "Bò viên", nameEn: "Beef balls", factVi: "Bò viên dai giòn, chấm tương đen tương ớt là hết ý.", factEn: "Springy beef balls – perfect with hoisin and chilli sauce." },
  { x: 54, y: 72, nameVi: "Bánh phở", nameEn: "Rice noodles", factVi: "Sợi bánh phở mềm, trụng nóng ngay trước khi chan nước.", factEn: "Soft rice noodles, blanched right before the broth goes in." },
  { x: 57, y: 33, nameVi: "Hành", nameEn: "Onions", factVi: "Hành tây thái lát và hành lá tươi cho tô phở thơm dậy.", factEn: "Sliced onion and fresh scallions lift the aroma of the bowl." },
];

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
    const sample = await getMenuItemBySlug(SUGGESTED_SLUG);
    if (sample?.imageId) {
      suggested = true;
      const byName = (name: string) => items.find((item) => item.isActive && item.nameVi === `Phở ${name}`)?.id ?? "";
      initial = {
        ...initial,
        bowlImageId: sample.imageId,
        bowlItemId: sample.id,
        parts: SUGGESTED_PARTS.map((part) => ({
          ...part,
          menuItemId: byName(part.nameVi === "Bò viên" ? "Viên" : part.nameVi),
        })),
      };
    }
  }

  return (
    <div>
      <h1 className="mb-1 text-2xl font-bold text-stone-900">Trang chủ</h1>
      <p className="mb-4 text-sm text-stone-600">Các phần khách thấy khi lướt trang chủ.</p>
      <HomepageTabs />
      <BowlEditor action={saveBowl} initial={initial} images={images} items={choices} maxParts={MAX_BOWL_PARTS} suggested={suggested} />
    </div>
  );
}

