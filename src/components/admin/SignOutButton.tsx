"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { authClient } from "@/lib/auth-client";
import { IconLogout } from "./icons";

/** `header`: nút chữ trên header (máy tính). `menu`: một ô trong menu "Thêm" (điện thoại). */
export function SignOutButton({ variant = "header" }: { variant?: "header" | "menu" }) {
  const router = useRouter();
  const [pending, setPending] = useState(false);

  async function onClick() {
    setPending(true);
    await authClient.signOut();
    router.replace("/admin/login");
    router.refresh();
  }

  const className =
    variant === "menu"
      ? "flex min-h-12 w-full items-center gap-2.5 rounded-xl px-3 text-left text-sm font-medium text-stone-800 hover:bg-stone-100 disabled:opacity-60"
      : "inline-flex min-h-11 items-center gap-2 rounded-lg px-3 text-sm font-medium text-stone-600 hover:bg-stone-100 hover:text-stone-900 disabled:opacity-60";

  return (
    <button type="button" onClick={onClick} disabled={pending} className={className}>
      <IconLogout className="text-stone-500" />
      {pending ? "Đang thoát…" : "Đăng xuất"}
    </button>
  );
}
