-- AlterEnum
ALTER TYPE "CancelReason" ADD VALUE 'NOT_CONFIRMED';

-- AlterTable
ALTER TABLE "site_settings" ADD COLUMN     "autoCancelMinutes" INTEGER NOT NULL DEFAULT 10;
