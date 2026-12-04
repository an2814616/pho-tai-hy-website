-- Ảnh đầu trang chuyển từ cột SiteSetting.menuImageId sang bảng page_banners (1 dòng / trang).
-- Thứ tự: tạo bảng → chép ảnh Thực đơn đã chọn (nếu có) → mới xoá cột cũ, để không mất dữ liệu.

-- CreateTable
CREATE TABLE "page_banners" (
    "page" TEXT NOT NULL,
    "imageId" TEXT NOT NULL,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "page_banners_pkey" PRIMARY KEY ("page")
);

-- CreateIndex
CREATE INDEX "page_banners_imageId_idx" ON "page_banners"("imageId");

-- AddForeignKey
ALTER TABLE "page_banners" ADD CONSTRAINT "page_banners_imageId_fkey" FOREIGN KEY ("imageId") REFERENCES "media_assets"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Chép ảnh trang Thực đơn sang bảng mới
INSERT INTO "page_banners" ("page", "imageId", "updatedAt")
SELECT 'menu', "menuImageId", CURRENT_TIMESTAMP
FROM "site_settings"
WHERE "id" = 'site' AND "menuImageId" IS NOT NULL;

-- DropForeignKey
ALTER TABLE "site_settings" DROP CONSTRAINT "site_settings_menuImageId_fkey";

-- AlterTable
ALTER TABLE "site_settings" DROP COLUMN "menuImageId";
