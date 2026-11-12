import type { Metadata } from "next";
import { CreateUserForm } from "@/components/admin/users/CreateUserForm";
import { UserRow, type UserRowData } from "@/components/admin/users/UserRow";
import { formatShopDateTime, formatShopDay } from "@/lib/hours";
import { requireRole } from "@/server/auth/session";
import { getAdminUsers } from "@/server/dal/admin-users";
import { createUser, resetUserPassword, setUserDisabled, updateUser } from "./actions";

/** Trang CMS đọc DB + phiên lúc request: cho phép chặn chờ khi chuyển trang. */
export const instant = false;

export const metadata: Metadata = { title: "Người dùng" };

/** Chỉ ADMIN: thêm tài khoản, đổi vai trò, khoá/mở khoá, đặt lại mật khẩu. Không có xoá (giữ lịch sử nhật ký). */
export default async function UsersPage() {
  const me = await requireRole("ADMIN");
  const users = await getAdminUsers();
  const rows: UserRowData[] = users.map((u) => ({
    id: u.id,
    name: u.name,
    email: u.email,
    role: u.role,
    disabled: u.disabledAt !== null,
    activeSessions: u._count.sessions,
    createdLabel: formatShopDay(u.createdAt, "vi"),
    lastSignInLabel: u.lastSignInAt ? formatShopDateTime(u.lastSignInAt, "vi") : null,
  }));

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-stone-900">Người dùng</h1>
        <p className="mt-1 text-sm text-stone-600">
          Tài khoản đăng nhập CMS. Biên tập sửa được thực đơn, bài viết, ảnh; chủ quán có thêm cấu hình, người dùng và nhật ký.
          Không xoá tài khoản để giữ lịch sử – hãy khoá khi nhân viên nghỉ.
        </p>
      </div>

      <section aria-labelledby="new-user">
        <h2 id="new-user" className="mb-3 text-lg font-semibold text-stone-900">
          Thêm tài khoản
        </h2>
        <CreateUserForm action={createUser} />
      </section>

      <section aria-labelledby="user-list">
        <h2 id="user-list" className="mb-3 text-lg font-semibold text-stone-900">
          Danh sách ({rows.length})
        </h2>
        <ul className="space-y-3">
          {rows.map((user) => (
            <UserRow
              key={user.id}
              user={user}
              isSelf={user.id === me.id}
              update={updateUser}
              setDisabled={setUserDisabled}
              resetPassword={resetUserPassword}
            />
          ))}
        </ul>
      </section>
    </div>
  );
}
