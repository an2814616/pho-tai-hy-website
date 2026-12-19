"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { menuPath, ui, type Lang } from "@/lib/i18n";
import { MenuBookIcon } from "./icons";

/** Ô "Thực đơn" đầu thanh dưới đáy – tô đậm khi đang ở Thực đơn hoặc trang một món. */
export function MobileMenuTab({ lang, className }: { lang: Lang; className: string }) {
  const href = menuPath(lang);
  const pathname = usePathname();
  const here = pathname === href || pathname.startsWith(`${href}/`);

  return (
    <Link href={href} aria-current={here ? "page" : undefined} className={`${className} ${here ? "bg-paper/10 text-brass-light" : ""}`}>
      <MenuBookIcon className="text-brass-light" />
      {ui[lang].menu}
    </Link>
  );
}
