# Quy tắc làm việc cho AI Agent (AI Agent Rules)

Dự án: **Website & CMS Phở Tài Hy**

## 1. Công nghệ cốt lõi (Bất biến)
- **Node.js**: 24 LTS
- **Framework**: Next.js 16 (hoặc 15.x LTS), App Router, thư mục `src/`, TypeScript strict, Tailwind CSS
- **Database & ORM**: PostgreSQL 17 (chạy Docker local). **Prisma 7.x (ghim cứng)** (`@prisma/client@^7`, `prisma@^7`, `@prisma/adapter-pg`). Tuyệt đối KHÔNG nâng lên Prisma 8 RC.
- **Xác thực**: **Better Auth** (không dùng Auth.js/NextAuth).
- **Validation**: Zod cho toàn bộ input, request body và query params.

## 2. Quy tắc an toàn & bảo mật
1. **Tuyệt đối không đọc, in hay sửa file `.env*`**: Không bao giờ đưa thông tin nhạy cảm vào code hay commit.
2. **Không tự ý cài package mới hay đổi kiến trúc**: Phải đề xuất và được phê duyệt trước.
3. **Chỉ chạy migration trên Database Local**: Tuyệt đối không kết nối database staging hay production.
4. **Không kết nối PostgreSQL MCP**: Chỉ dùng Prisma Studio để xem dữ liệu local. Không dùng tool có quyền truy xuất trực tiếp database ngoài tầm kiểm soát.

## 3. Quy trình làm việc (Plan -> Execute -> Verify)
1. Luôn đề xuất kế hoạch và danh sách file cụ thể trước khi sửa.
2. Mỗi lần chỉ xử lý 1 đầu việc nhỏ gọn (khoảng 30-60 phút).
3. Luôn chạy kiểm tra `npm run lint` và `npm run build` trước khi báo hoàn thành.
4. Không tự ý thực hiện lệnh `git push`. Commit message chuẩn tiếng Anh theo định dạng Conventional Commits (`feat: ...`, `fix: ...`).

