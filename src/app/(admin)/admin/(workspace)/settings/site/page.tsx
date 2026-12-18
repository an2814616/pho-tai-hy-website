import type { Metadata } from "next";
import Link from "next/link";
import { SiteSettingForm, type SiteSettingFormValues } from "@/components/admin/site/SiteSettingForm";
import { getMediaOptions } from "@/server/dal/admin-media";
import { getAdminHeroSlides, getAdminPageBanners, getAdminSiteSetting } from "@/server/dal/admin-site";
import { PAGE_BANNER_PAGES, pageBannerField } from "@/lib/page-banners";
import { SITE_SETTING_KEYS } from "@/server/site/schemas";
import { saveSiteSetting } from "./actions";

/** Trang CMS đọc DB + phiên lúc request: cho phép chặn chờ khi chuyển trang. */
export const instant = false;

export const metadata: Metadata = { title: "Trang chủ & giới thiệu" };

export default async function SiteSettingsPage() {
  const [setting, images, slides, banners] = await Promise.all([
    getAdminSiteSetting(),
    getMediaOptions(),
    getAdminHeroSlides(),
    getAdminPageBanners(),
  ]);

  const initial: SiteSettingFormValues = {
    ...Object.fromEntries(
      SITE_SETTING_KEYS.map((key) => {
        const value = setting?.[key];
        return [key, value === null || value === undefined ? "" : String(value)];
      }),
    ),
    heroSlideIds: slides.map((slide) => slide.imageId).join(","),
    heroSlideCaptions: JSON.stringify(
      Object.fromEntries(
        slides.map((slide) => [slide.imageId, { vi: slide.captionVi ?? "", en: slide.captionEn ?? "" }]),
      ),
    ),
    ...Object.fromEntries(
      PAGE_BANNER_PAGES.map((page) => [pageBannerField(page), banners.find((b) => b.page === page)?.imageId ?? ""]),
    ),
  };

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-baseline justify-between gap-2">
        <h1 className="text-2xl font-bold text-stone-900">Trang chủ &amp; giới thiệu</h1>
        <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm font-medium">
          <Link href="/" target="_blank" className="text-red-700 hover:underline">
            Xem trang chủ ↗
          </Link>
          <Link href="/gioi-thieu" target="_blank" className="text-red-700 hover:underline">
            Xem trang Giới thiệu ↗
          </Link>
          <Link href="/thuc-don" target="_blank" className="text-red-700 hover:underline">
            Xem trang Thực đơn ↗
          </Link>
        </div>
      </div>
      <SiteSettingForm action={saveSiteSetting} initial={initial} images={images} />
    </div>
  );
}
