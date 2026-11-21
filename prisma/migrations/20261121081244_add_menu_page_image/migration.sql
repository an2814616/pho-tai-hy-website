-- AlterTable
ALTER TABLE "site_settings" ADD COLUMN     "menuImageId" TEXT;

-- AddForeignKey
ALTER TABLE "site_settings" ADD CONSTRAINT "site_settings_menuImageId_fkey" FOREIGN KEY ("menuImageId") REFERENCES "media_assets"("id") ON DELETE SET NULL ON UPDATE CASCADE;
