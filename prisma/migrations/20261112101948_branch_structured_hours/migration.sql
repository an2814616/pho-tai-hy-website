-- Giờ mở cửa dạng chữ → giữ lại làm ghi chú (đổi tên cột, KHÔNG xoá dữ liệu)
ALTER TABLE "branches" RENAME COLUMN "openingHoursVi" TO "hoursNoteVi";
ALTER TABLE "branches" RENAME COLUMN "openingHoursEn" TO "hoursNoteEn";
ALTER TABLE "branches" ALTER COLUMN "hoursNoteVi" DROP NOT NULL;
ALTER TABLE "branches" ADD COLUMN "zaloPhone" TEXT;

-- CreateTable
CREATE TABLE "opening_hours" (
    "id" TEXT NOT NULL,
    "branchId" TEXT NOT NULL,
    "dayOfWeek" INTEGER NOT NULL,
    "isClosed" BOOLEAN NOT NULL DEFAULT false,
    "opensMinute" INTEGER NOT NULL DEFAULT 360,
    "closesMinute" INTEGER NOT NULL DEFAULT 1320,

    CONSTRAINT "opening_hours_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "special_hours" (
    "id" TEXT NOT NULL,
    "branchId" TEXT NOT NULL,
    "date" DATE NOT NULL,
    "isClosed" BOOLEAN NOT NULL DEFAULT true,
    "opensMinute" INTEGER,
    "closesMinute" INTEGER,
    "noteVi" TEXT,
    "noteEn" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "special_hours_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "opening_hours_branchId_dayOfWeek_key" ON "opening_hours"("branchId", "dayOfWeek");

-- CreateIndex
CREATE INDEX "special_hours_date_idx" ON "special_hours"("date");

-- CreateIndex
CREATE UNIQUE INDEX "special_hours_branchId_date_key" ON "special_hours"("branchId", "date");

-- AddForeignKey
ALTER TABLE "opening_hours" ADD CONSTRAINT "opening_hours_branchId_fkey" FOREIGN KEY ("branchId") REFERENCES "branches"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "special_hours" ADD CONSTRAINT "special_hours_branchId_fkey" FOREIGN KEY ("branchId") REFERENCES "branches"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Tạo sẵn 7 dòng giờ mở cửa (06:00–22:00) cho chi nhánh đã có, để chủ quán sửa trong CMS
INSERT INTO "opening_hours" ("id", "branchId", "dayOfWeek")
SELECT gen_random_uuid()::text, b."id", d.day
FROM "branches" b CROSS JOIN generate_series(0, 6) AS d(day);
