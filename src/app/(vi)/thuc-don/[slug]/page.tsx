import type { Metadata } from "next";
import { Suspense } from "react";
import {
  BackToMenuLink,
  MenuItemDetail,
  MenuItemDetailFallback,
  menuItemMetadata,
} from "@/components/public/MenuItemDetail";

export async function generateMetadata({
  params,
}: PageProps<"/thuc-don/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  return menuItemMetadata(slug, "vi");
}

export default function MenuItemPage({ params }: PageProps<"/thuc-don/[slug]">) {
  return (
    <div className="mx-auto max-w-6xl px-4 py-10 md:px-6 md:py-14">
      <BackToMenuLink lang="vi" />
      <Suspense fallback={<MenuItemDetailFallback lang="vi" />}>
        <MenuItemDetail params={params} lang="vi" />
      </Suspense>
    </div>
  );
}
