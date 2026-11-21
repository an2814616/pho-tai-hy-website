-- CreateEnum
CREATE TYPE "MenuCategoryLayout" AS ENUM ('AUTO', 'CARDS', 'LIST');

-- AlterTable
ALTER TABLE "menu_categories" ADD COLUMN     "layout" "MenuCategoryLayout" NOT NULL DEFAULT 'AUTO';
