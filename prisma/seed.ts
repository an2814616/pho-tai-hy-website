/**
 * DỮ LIỆU MẪU – Phở Tài Hy
 *
 * Thực đơn và giá do anh Tài cung cấp ngày 12/11/2026 để phát triển giao diện.
 * Mô tả món, bản tiếng Anh và thông tin chi nhánh là dữ liệu mẫu, CHƯA được chủ quán xác nhận.
 *
 * Chỉ chạy trên database local: `npm run db:seed`.
 * Chạy lại nhiều lần không tạo bản trùng (upsert theo slug), nhưng sẽ ghi đè các bản ghi cùng slug.
 */
import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";

const LOCAL_HOSTS = new Set(["localhost", "127.0.0.1", "::1", "[::1]"]);

function assertLocalDatabase(url: string | undefined): string {
  if (!url) {
    throw new Error("DATABASE_URL is not set");
  }
  if (process.env.NODE_ENV === "production") {
    throw new Error("Refusing to seed sample data when NODE_ENV=production");
  }
  const host = new URL(url).hostname;
  if (!LOCAL_HOSTS.has(host)) {
    throw new Error(`Refusing to seed sample data into non-local database host "${host}"`);
  }
  return url;
}

type SeedCategory = {
  slug: string;
  nameVi: string;
  nameEn: string;
  displayOrder: number;
};

type SeedItem = {
  slug: string;
  categorySlug: string;
  nameVi: string;
  nameEn: string;
  descriptionVi: string;
  descriptionEn: string;
  /** Giá VNĐ, số nguyên */
  price: number;
  isFeatured?: boolean;
};

const categories: SeedCategory[] = [
  { slug: "pho", nameVi: "Phở", nameEn: "Pho", displayOrder: 1 },
  { slug: "sup-tuy", nameVi: "Súp tủy", nameEn: "Bone Marrow Soup", displayOrder: 2 },
];

const items: SeedItem[] = [
  {
    slug: "pho-tai",
    categorySlug: "pho",
    nameVi: "Phở Tái",
    nameEn: "Rare Beef Pho",
    descriptionVi: "Phở bò với thịt bò tái thái mỏng, chần trong nước dùng nóng.",
    descriptionEn: "Beef pho with thinly sliced rare beef, cooked by the hot broth.",
    price: 45_000,
    isFeatured: true,
  },
  {
    slug: "pho-tai-gau",
    categorySlug: "pho",
    nameVi: "Phở Tái Gầu",
    nameEn: "Rare Beef & Fatty Brisket Pho",
    descriptionVi: "Phở bò tái kèm gầu bò béo mềm.",
    descriptionEn: "Beef pho with rare beef and tender fatty brisket.",
    price: 55_000,
  },
  {
    slug: "pho-tai-nam",
    categorySlug: "pho",
    nameVi: "Phở Tái Nạm",
    nameEn: "Rare Beef & Flank Pho",
    descriptionVi: "Phở bò tái kèm nạm bò thái mỏng.",
    descriptionEn: "Beef pho with rare beef and thinly sliced flank.",
    price: 55_000,
  },
  {
    slug: "pho-tai-gan",
    categorySlug: "pho",
    nameVi: "Phở Tái Gân",
    nameEn: "Rare Beef & Tendon Pho",
    descriptionVi: "Phở bò tái kèm gân bò hầm giòn sần sật.",
    descriptionEn: "Beef pho with rare beef and slow-cooked beef tendon.",
    price: 55_000,
  },
  {
    slug: "pho-tai-vien",
    categorySlug: "pho",
    nameVi: "Phở Tái Viên",
    nameEn: "Rare Beef & Meatball Pho",
    descriptionVi: "Phở bò tái kèm bò viên.",
    descriptionEn: "Beef pho with rare beef and beef meatballs.",
    price: 55_000,
  },
  {
    slug: "pho-tai-bap",
    categorySlug: "pho",
    nameVi: "Phở Tái Bắp",
    nameEn: "Rare Beef & Shank Pho",
    descriptionVi: "Phở bò tái kèm bắp bò thái mỏng.",
    descriptionEn: "Beef pho with rare beef and thinly sliced beef shank.",
    price: 55_000,
  },
  {
    slug: "sup-tuy-tai-trung-hau",
    categorySlug: "sup-tuy",
    nameVi: "Súp Tủy Tái Trứng Hàu",
    nameEn: "Bone Marrow Soup with Rare Beef, Egg & Oyster",
    descriptionVi: "Súp tủy bò kèm thịt bò tái, trứng và hàu.",
    descriptionEn: "Beef bone marrow soup with rare beef, egg and oyster.",
    price: 80_000,
    isFeatured: true,
  },
  {
    slug: "sup-tuy-trung",
    categorySlug: "sup-tuy",
    nameVi: "Súp Tủy Trứng",
    nameEn: "Bone Marrow Soup with Egg",
    descriptionVi: "Súp tủy bò kèm trứng.",
    descriptionEn: "Beef bone marrow soup with egg.",
    price: 40_000,
  },
];

const branch = {
  id: "main-branch",
  name: "Phở Tài Hy",
  address: "Đang cập nhật",
  phone: "0900000000",
  zaloPhone: null,
  googleMapsUrl: null,
  hoursNoteVi: null,
  hoursNoteEn: null,
  isActive: true,
};

/** Giờ mở cửa mặc định: 06:00 – 22:00 cả tuần (0 = Chủ nhật … 6 = Thứ bảy). */
const weeklyHours = [0, 1, 2, 3, 4, 5, 6].map((dayOfWeek) => ({
  dayOfWeek,
  isClosed: false,
  opensMinute: 6 * 60,
  closesMinute: 22 * 60,
}));

/** Nội dung website mẫu (dữ liệu tạm – chủ quán sửa ở /admin/settings/site). Không ghi đè nếu đã có. */
const siteSetting = {
  id: "site",
  heroTitleVi: "Phở bò gia truyền, nấu mới mỗi ngày",
  heroTitleEn: "Family-recipe beef pho, made fresh every day",
  heroTextVi:
    "Nước dùng trong, ngọt vị xương bò. Bánh phở mềm, thịt bò thái tại quán. Một bát phở đúng vị, giá rõ ràng.",
  heroTextEn:
    "Clear broth simmered from beef bones, soft rice noodles and beef sliced in-house. Honest pho at honest prices.",
  storyTitleVi: "Câu chuyện của quán",
  storyTitleEn: "Our story",
  storyVi: [
    "Phở Tài Hy bắt đầu từ công thức nấu phở của gia đình, được giữ nguyên qua nhiều năm.",
    "Mỗi ngày, quán ninh nước dùng từ sớm, chọn thịt bò trong ngày và chuẩn bị rau thơm tươi. Chúng tôi muốn mỗi bát phở đều giống nhau: đậm đà, sạch sẽ và đáng đồng tiền.",
  ].join("\n\n"),
  storyEn: [
    "Phở Tài Hy began with a family pho recipe that has been kept unchanged for years.",
    "Every day we start the broth early, choose fresh beef and prepare fresh herbs. We want every bowl to taste the same: rich, clean and good value.",
  ].join("\n\n"),
};

async function main() {
  const connectionString = assertLocalDatabase(process.env.DATABASE_URL);
  const db = new PrismaClient({ adapter: new PrismaPg({ connectionString }) });

  try {
    await db.$transaction(async (tx) => {
      const { id, ...branchData } = branch;
      await tx.branch.upsert({
        where: { id },
        create: branch,
        update: branchData,
      });
      for (const { dayOfWeek, ...hours } of weeklyHours) {
        await tx.openingHours.upsert({
          where: { branchId_dayOfWeek: { branchId: id, dayOfWeek } },
          create: { branchId: id, dayOfWeek, ...hours },
          update: hours,
        });
      }

      await tx.siteSetting.upsert({ where: { id: siteSetting.id }, create: siteSetting, update: {} });

      const categoryIds = new Map<string, string>();
      for (const { slug, ...data } of categories) {
        const category = await tx.menuCategory.upsert({
          where: { slug },
          create: { slug, ...data },
          update: data,
        });
        categoryIds.set(slug, category.id);
      }

      for (const [index, { slug, categorySlug, isFeatured = false, ...data }] of items.entries()) {
        const categoryId = categoryIds.get(categorySlug);
        if (!categoryId) {
          throw new Error(`Unknown category "${categorySlug}" for item "${slug}"`);
        }
        const values = { ...data, isFeatured, categoryId, displayOrder: index + 1 };
        await tx.menuItem.upsert({
          where: { slug },
          create: { slug, ...values },
          update: values,
        });
      }
    });

    const [branches, categoryCount, itemCount] = await Promise.all([
      db.branch.count(),
      db.menuCategory.count(),
      db.menuItem.count(),
    ]);
    console.log(
      `Seeded sample data: ${branches} branch, ${categoryCount} categories, ${itemCount} menu items`,
    );
  } finally {
    await db.$disconnect();
  }
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
