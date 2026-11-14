import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { LoginForm } from "@/components/admin/LoginForm";
import { getCurrentUser } from "@/server/auth/session";

export const metadata: Metadata = { title: "Đăng nhập" };

/** Đã đăng nhập mà mở trang này → vào thẳng CMS. */
async function RedirectIfSignedIn() {
  if (await getCurrentUser()) redirect("/admin");
  return null;
}

export default function LoginPage() {
  return (
    <main className="relative flex min-h-screen flex-col items-center bg-stone-100 px-4 pb-10">
      <Suspense fallback={null}>
        <RedirectIfSignedIn />
      </Suspense>
      {/* Dải đỏ biển hiệu + hoa hồi mờ – cùng chất liệu với website */}
      <div aria-hidden="true" className="pattern-anise absolute inset-x-0 top-0 h-64 bg-red-700" />
      <div className="relative mt-16 mb-8 text-center text-white sm:mt-20">
        <p className="font-display text-4xl font-semibold tracking-tight">Phở Tài Hy</p>
        <p className="mt-1 text-xs font-semibold uppercase tracking-[0.25em] text-brass-light">Quản trị</p>
      </div>
      <div className="relative w-full max-w-sm rounded-2xl border border-stone-200 bg-white p-6 shadow-lg sm:p-8">
        <h1 className="mb-6 text-2xl text-stone-900">Đăng nhập</h1>
        <LoginForm />
        <p className="mt-6 border-t border-stone-100 pt-4 text-xs leading-relaxed text-stone-500">
          Không có chức năng tự đăng ký. Quên mật khẩu: liên hệ chủ quán (ADMIN) để đặt lại.
        </p>
      </div>
    </main>
  );
}
