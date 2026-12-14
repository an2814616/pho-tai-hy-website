import type { Metadata } from "next";
import { BehindEditor, type BehindMomentDraft } from "@/components/admin/home/BehindEditor";
import { HomepageTabs } from "@/components/admin/home/HomepageTabs";
import { getMediaOptions } from "@/server/dal/admin-media";
import { getAdminBehind } from "@/server/dal/admin-site";
import { MAX_BEHIND_MOMENTS } from "@/server/home/schemas";
import { saveBehind } from "../actions";

/** Trang CMS đọc DB + phiên lúc request: cho phép chặn chờ khi chuyển trang. */
export const instant = false;

export const metadata: Metadata = { title: "Trang chủ – Đằng sau mỗi tô phở" };

/**
 * Bản nháp gợi ý (chưa lưu) khi chưa có khoảnh khắc nào – bố cục theo đề xuất chủ quán 15/12/2026:
 * rạng sáng ninh xương → bò tươi → mở cửa → bàn ăn. Câu chữ dựa trên nội dung quán đã đăng (nước dùng ninh hàng giờ
 * bằng xương ống, bò tươi thái mỗi ngày, mở cửa 6:00); chủ quán sửa cho đúng rồi Lưu, ảnh bổ sung sau.
 */
const SUGGESTED: BehindMomentDraft[] = [
  {
    timeVi: "Rạng sáng",
    timeEn: "Before dawn",
    titleVi: "Ninh xương",
    titleEn: "Simmering the bones",
    textVi: "Nồi nước dùng ninh hàng giờ bằng xương ống, lửa liu riu để nước trong và ngọt tự nhiên.",
    textEn: "The broth simmers for hours on marrow bones, kept low so it stays clear and naturally sweet.",
    imageId: "",
  },
  {
    timeVi: "Sáng sớm",
    timeEn: "Early morning",
    titleVi: "Bò tươi mỗi ngày",
    titleEn: "Fresh beef, every day",
    textVi: "Bò tươi về trong ngày, thái mỏng ngay tại quán – không dùng thịt để qua đêm.",
    textEn: "Beef arrives fresh each day and is sliced thin right here in the shop.",
    imageId: "",
  },
  {
    timeVi: "6:00 sáng",
    timeEn: "6:00 am",
    titleVi: "Mở cửa",
    titleEn: "Doors open",
    textVi: "Trụng bánh, xếp thịt, chan nước dùng sôi – tô phở đầu tiên trong ngày ra bàn.",
    textEn: "Noodles blanched, beef laid on, boiling broth poured – the first bowl of the day is served.",
    imageId: "",
  },
  {
    timeVi: "Cả ngày",
    timeEn: "All day",
    titleVi: "Bên bàn ăn",
    titleEn: "At the table",
    textVi: "Rau thơm, chanh, ớt, tương đen tương ớt để sẵn – anh chị nêm theo khẩu vị của mình.",
    textEn: "Herbs, lime, chilli, hoisin and chilli sauce on every table – season it your way.",
    imageId: "",
  },
];

/** Chỉ ADMIN (requireRole trong DAL / action). */
export default async function HomepageBehindPage() {
  const [{ site, moments }, images] = await Promise.all([getAdminBehind(), getMediaOptions()]);
  const suggested = moments.length === 0;
  const drafts: BehindMomentDraft[] = suggested
    ? SUGGESTED
    : moments.map((m) => ({
        timeVi: m.timeVi ?? "",
        timeEn: m.timeEn ?? "",
        titleVi: m.titleVi,
        titleEn: m.titleEn ?? "",
        textVi: m.textVi,
        textEn: m.textEn ?? "",
        imageId: m.imageId ?? "",
      }));

  return (
    <div>
      <h1 className="mb-1 text-2xl font-bold text-stone-900">Trang chủ</h1>
      <p className="mb-4 text-sm text-stone-600">Các phần khách thấy khi lướt trang chủ.</p>
      <HomepageTabs />
      <BehindEditor
        action={saveBehind}
        initial={{ behindTitleVi: site?.behindTitleVi ?? "", behindTitleEn: site?.behindTitleEn ?? "", moments: drafts }}
        images={images}
        max={MAX_BEHIND_MOMENTS}
        suggested={suggested}
      />
    </div>
  );
}
