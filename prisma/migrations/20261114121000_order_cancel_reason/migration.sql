-- CreateEnum
CREATE TYPE "CancelReason" AS ENUM ('SOLD_OUT', 'BUSY', 'OUT_OF_AREA', 'CUSTOMER_REQUEST', 'UNREACHABLE', 'OTHER');

-- AlterTable
ALTER TABLE "orders" ADD COLUMN     "cancelNote" TEXT,
ADD COLUMN     "cancelReason" "CancelReason";
