# Phở Tài Hy – Website & CMS

## Bối cảnh
Website chính thức + CMS riêng cho nhà hàng Phở Tài Hy. Trả lời bằng tiếng Việt.

## Công nghệ (KHÔNG tự ý thay đổi)
- Node 24 LTS, Next.js 16 (App Router, src/), TypeScript strict, Tailwind CSS
- PostgreSQL 17, **Prisma 7** (ghim prisma@^7, @prisma/client@^7, @prisma/adapter-pg).
  KHÔNG dùng Prisma 8. Tài liệu tham khảo: https://www.prisma.io/docs/orm/v7
- Xác thực: Better Auth (không dùng Auth.js/NextAuth)
- Validation: Zod cho mọi dữ liệu vào từ form và API

## Quy tắc làm việc
1. Luôn trình bày kế hoạch và danh sách file sẽ sửa, CHỜ anh Tài đồng ý rồi mới làm.
2. Không cài thêm thư viện, không đổi kiến trúc, không mở rộng phạm vi khi chưa hỏi.
3. Mỗi lần chỉ làm một việc nhỏ; chạy `npm run lint` và `npm run build` trước khi báo xong.
4. Không đọc, in ra hay sửa file .env. Không đưa bí mật vào code.
5. Chỉ chạy migration trên database local. Không kết nối database staging/production.
6. Không tự `git push`. Commit message tiếng Anh, dạng `feat: ...`, `fix: ...`.

## Lệnh
- Dev: `npm run dev` · Lint: `npm run lint` · Build: `npm run build`
- Database local: `docker compose up -d`
- Prisma Studio: `npx prisma studio`

