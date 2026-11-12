-- CreateTable
CREATE TABLE "site_settings" (
    "id" TEXT NOT NULL DEFAULT 'site',
    "heroTitleVi" TEXT NOT NULL,
    "heroTitleEn" TEXT,
    "heroTextVi" TEXT NOT NULL,
    "heroTextEn" TEXT,
    "heroImageId" TEXT,
    "storyTitleVi" TEXT NOT NULL,
    "storyTitleEn" TEXT,
    "storyVi" TEXT NOT NULL,
    "storyEn" TEXT,
    "storyImageId" TEXT,
    "establishedYear" INTEGER,
    "facebookUrl" TEXT,
    "instagramUrl" TEXT,
    "tiktokUrl" TEXT,
    "seoDescriptionVi" TEXT,
    "seoDescriptionEn" TEXT,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "site_settings_pkey" PRIMARY KEY ("id")
);

-- AddForeignKey
ALTER TABLE "site_settings" ADD CONSTRAINT "site_settings_heroImageId_fkey" FOREIGN KEY ("heroImageId") REFERENCES "media_assets"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "site_settings" ADD CONSTRAINT "site_settings_storyImageId_fkey" FOREIGN KEY ("storyImageId") REFERENCES "media_assets"("id") ON DELETE SET NULL ON UPDATE CASCADE;
