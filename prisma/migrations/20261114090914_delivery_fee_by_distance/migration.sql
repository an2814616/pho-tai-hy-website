-- ADR 0003: phí giao theo quãng đường trên bản đồ, tổng tiền chốt lúc đặt.

-- AlterTable
ALTER TABLE "branches" ADD COLUMN     "latitude" DOUBLE PRECISION,
ADD COLUMN     "longitude" DOUBLE PRECISION;

-- AlterTable: đơn cũ (trước ADR 0003) không có phí giao → total = subtotal
ALTER TABLE "orders" ADD COLUMN     "deliveryFee" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "deliveryLat" DOUBLE PRECISION,
ADD COLUMN     "deliveryLng" DOUBLE PRECISION,
ADD COLUMN     "distanceMeters" INTEGER,
ADD COLUMN     "surcharge" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "surchargeLabel" TEXT,
ADD COLUMN     "total" INTEGER;
UPDATE "orders" SET "total" = "subtotal";
ALTER TABLE "orders" ALTER COLUMN "total" SET NOT NULL;

-- AlterTable
ALTER TABLE "site_settings" ADD COLUMN     "deliveryFeePerKm" INTEGER NOT NULL DEFAULT 5000,
ADD COLUMN     "deliveryMaxMeters" INTEGER NOT NULL DEFAULT 5000,
ADD COLUMN     "deliveryMinFee" INTEGER,
ADD COLUMN     "freeDeliveryFrom" INTEGER,
ADD COLUMN     "surchargeAmount" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "surchargeEnabled" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "surchargeLabelEn" TEXT,
ADD COLUMN     "surchargeLabelVi" TEXT;
