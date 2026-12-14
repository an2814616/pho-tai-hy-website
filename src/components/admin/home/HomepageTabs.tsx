"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const TABS = [
  { href: "/admin/homepage", label: "Giải phẫu tô phở" },
  { href: "/admin/homepage/behind", label: "Đằng sau mỗi tô phở" },
  { href: "/admin/settings/site", label: "Ảnh & chữ đầu trang ↗" },
];

/** Các phần của trang chủ trong CMS (bước 47) – hàng tab cuộn ngang được trên điện thoại. */
export function HomepageTabs() {
  const pathname = usePathname();
  return (
    <nav aria-label="Các phần trang chủ" className="-mx-4 mb-5 overflow-x-auto px-4">
      <ul className="flex min-w-max gap-1 rounded-xl bg-stone-100 p-1">
        {TABS.map((tab) => {
          const active = pathname === tab.href;
          return (
            <li key={tab.href}>
              <Link
                href={tab.href}
                aria-current={active ? "page" : undefined}
                className={`inline-flex min-h-10 items-center rounded-lg px-3.5 text-sm font-medium transition-colors ${
                  active ? "bg-white text-red-800 shadow-xs" : "text-stone-600 hover:text-stone-900"
                }`}
              >
                {tab.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
