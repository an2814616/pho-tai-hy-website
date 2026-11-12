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
    <main className="flex min-h-screen items-center justify-center bg-stone-50 p-4">
      <Suspense fallback={null}>
        <RedirectIfSignedIn />
      </Suspense>
      <div className="w-full max-w-sm rounded-2xl border border-stone-200 bg-white p-6 shadow-sm">
        <p className="mb-1 text-sm font-semibold text-red-700">Phở Tài Hy</p>
        <h1 className="mb-6 text-2xl font-bold text-stone-900">Đăng nhập quản trị</h1>
        <LoginForm />
        <p className="mt-6 text-xs text-stone-500">
          Không có chức năng tự đăng ký. Quên mật khẩu: liên hệ chủ quán (ADMIN) để đặt lại.
        </p>
      </div>
    </main>
  );
}
