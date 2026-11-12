import type { Metadata } from "next";
import { ChangePasswordForm } from "@/components/admin/users/ChangePasswordForm";
import { MIN_PASSWORD_LENGTH } from "@/server/auth";
import { requireUser } from "@/server/auth/session";
import { ROLE_LABEL } from "@/server/users/schemas";
import { changeOwnPassword } from "./actions";

/** Trang CMS đọc phiên lúc request: cho phép chặn chờ khi chuyển trang. */
export const instant = false;

export const metadata: Metadata = { title: "Tài khoản của tôi" };

export default async function AccountPage() {
  const user = await requireUser();
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-stone-900">Tài khoản của tôi</h1>
        <dl className="mt-3 grid max-w-md grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
          <dt className="text-stone-500">Tên</dt>
          <dd className="text-stone-900">{user.name}</dd>
          <dt className="text-stone-500">Email</dt>
          <dd className="text-stone-900">{user.email}</dd>
          <dt className="text-stone-500">Vai trò</dt>
          <dd className="text-stone-900">{ROLE_LABEL[user.role]}</dd>
        </dl>
        <p className="mt-2 text-xs text-stone-500">Muốn đổi tên hay email, nhờ chủ quán sửa ở trang Người dùng.</p>
      </div>
      <section aria-labelledby="change-password">
        <h2 id="change-password" className="mb-3 text-lg font-semibold text-stone-900">
          Đổi mật khẩu
        </h2>
        <ChangePasswordForm action={changeOwnPassword} minLength={MIN_PASSWORD_LENGTH} />
      </section>
    </div>
  );
}
