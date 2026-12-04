-- Bước 16a: gộp "Đã xác nhận" thành "Đang nấu" (đổi tên, giữ đơn cũ), thêm "Đang giao".
ALTER TYPE "OrderStatus" RENAME VALUE 'CONFIRMED' TO 'PREPARING';
ALTER TYPE "OrderStatus" ADD VALUE 'DELIVERING' BEFORE 'COMPLETED';

-- Lần đổi trạng thái gần nhất; đơn cũ lấy theo updatedAt
ALTER TABLE "orders" ADD COLUMN "statusChangedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;
UPDATE "orders" SET "statusChangedAt" = "updatedAt";
