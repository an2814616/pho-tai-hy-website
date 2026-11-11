# Chính sách bảo mật – Phở Tài Hy

## Báo cáo lỗ hổng

Nếu phát hiện lỗ hổng bảo mật trong website hoặc CMS Phở Tài Hy, **không tạo issue công khai**.
Hãy báo riêng cho người quản trị kỹ thuật qua GitHub Security Advisories của repository
(tab **Security → Report a vulnerability**) hoặc liên hệ trực tiếp người phụ trách dự án.

Vui lòng kèm: mô tả lỗi, các bước tái hiện, mức ảnh hưởng dự kiến. Chúng tôi sẽ phản hồi
và xử lý sớm nhất có thể.

## Quy tắc bảo mật trong dự án

- Không commit file `.env` hay bất kỳ mật khẩu, token, khoá API nào vào **bất kỳ** repository nào.
  Chỉ commit `.env.example` (tên biến, giá trị mẫu cho môi trường local).
- Mỗi môi trường (dev / staging / production) có database và biến môi trường riêng.
- Công cụ AI (Claude Code, MCP, agent khác) **không** được kết nối database staging/production.
- `prisma migrate reset` chỉ được chạy trên máy local.
- Mọi dữ liệu vào từ form và API phải được kiểm tra bằng Zod.
- Tài khoản quản trị CMS không mở đăng ký tự do; chỉ chủ quán cấp tài khoản.
- Next.js phát hành bản vá bảo mật hằng tháng – kiểm tra và cập nhật định kỳ.
- Bật 2FA cho GitHub và các tài khoản hạ tầng; bật Secret scanning và Push protection cho repository.

## Phiên bản được hỗ trợ

Chỉ nhánh `main` (bản đang triển khai) được nhận bản vá bảo mật.
