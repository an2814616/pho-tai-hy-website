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
}: PageProps<"/en/menu/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  return menuItemMetadata(slug, "en");
}

export default function EnglishMenuItemPage({ params }: PageProps<"/en/menu/[slug]">) {
  return (
    <div className="mx-auto max-w-5xl px-4 py-8">
      <BackToMenuLink lang="en" />
      <Suspense fallback={<MenuItemDetailFallback lang="en" />}>
        <MenuItemDetail params={params} lang="en" />
      </Suspense>
    </div>
  );
}
