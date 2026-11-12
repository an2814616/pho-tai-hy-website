import { requireRole } from "@/server/auth/session";

/** Chỉ ADMIN (chủ quán). Nội dung làm ở các bước sau trong docs/HANDOFF.md. */
export default async function Page() {
  await requireRole("ADMIN");
  return (
    <div>
      <h1 className="mb-4 text-2xl font-bold">Quản lý người dùng</h1>
      <p className="text-stone-500">Trang đang được xây dựng.</p>
    </div>
  );
}
