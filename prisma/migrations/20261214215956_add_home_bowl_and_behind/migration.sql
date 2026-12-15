-- AlterTable
ALTER TABLE "site_settings" ADD COLUMN     "behindTitleEn" TEXT,
ADD COLUMN     "behindTitleVi" TEXT,
ADD COLUMN     "bowlImageId" TEXT,
ADD COLUMN     "bowlIntroEn" TEXT,
ADD COLUMN     "bowlIntroVi" TEXT,
ADD COLUMN     "bowlItemId" TEXT,
ADD COLUMN     "bowlTitleEn" TEXT,
ADD COLUMN     "bowlTitleVi" TEXT,
ADD COLUMN     "googleReviewUrl" TEXT;

-- CreateTable
CREATE TABLE "bowl_parts" (
    "id" TEXT NOT NULL,
    "x" DOUBLE PRECISION NOT NULL,
    "y" DOUBLE PRECISION NOT NULL,
    "nameVi" TEXT NOT NULL,
    "nameEn" TEXT,
    "factVi" TEXT NOT NULL,
    "factEn" TEXT,
    "menuItemId" TEXT,
    "displayOrder" INTEGER NOT NULL,

    CONSTRAINT "bowl_parts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "behind_moments" (
    "id" TEXT NOT NULL,
    "timeVi" TEXT,
    "timeEn" TEXT,
    "titleVi" TEXT NOT NULL,
    "titleEn" TEXT,
    "textVi" TEXT NOT NULL,
    "textEn" TEXT,
    "imageId" TEXT,
    "displayOrder" INTEGER NOT NULL,

    CONSTRAINT "behind_moments_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "bowl_parts_displayOrder_idx" ON "bowl_parts"("displayOrder");

-- CreateIndex
CREATE INDEX "bowl_parts_menuItemId_idx" ON "bowl_parts"("menuItemId");

-- CreateIndex
CREATE INDEX "behind_moments_displayOrder_idx" ON "behind_moments"("displayOrder");

-- CreateIndex
CREATE INDEX "behind_moments_imageId_idx" ON "behind_moments"("imageId");

-- AddForeignKey
ALTER TABLE "site_settings" ADD CONSTRAINT "site_settings_bowlImageId_fkey" FOREIGN KEY ("bowlImageId") REFERENCES "media_assets"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "site_settings" ADD CONSTRAINT "site_settings_bowlItemId_fkey" FOREIGN KEY ("bowlItemId") REFERENCES "menu_items"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "bowl_parts" ADD CONSTRAINT "bowl_parts_menuItemId_fkey" FOREIGN KEY ("menuItemId") REFERENCES "menu_items"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "behind_moments" ADD CONSTRAINT "behind_moments_imageId_fkey" FOREIGN KEY ("imageId") REFERENCES "media_assets"("id") ON DELETE SET NULL ON UPDATE CASCADE;
