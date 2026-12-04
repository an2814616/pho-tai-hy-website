import type { Metadata } from "next";
import { Suspense } from "react";
import { MenuBoard } from "@/components/public/MenuBoard";
import { MenuStructuredData } from "@/components/public/StructuredData";
import { TableSurface } from "@/components/public/TablePage";
import { menuMetadata } from "@/server/seo/menu-metadata";

export function generateMetadata(): Promise<Metadata> {
  return menuMetadata("en");
}

export default function EnglishMenuPage() {
  return (
    <>
      <TableSurface>
        <div className="pt-4 md:pt-10">
          <MenuBoard lang="en" />
        </div>
      </TableSurface>
      <Suspense fallback={null}>
        <MenuStructuredData lang="en" />
      </Suspense>
    </>
  );
}
