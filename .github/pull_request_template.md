## Mô tả

<!-- PR này làm MỘT việc gì? Vì sao cần làm? -->

## Loại thay đổi

- [ ] `feat` – tính năng mới
- [ ] `fix` – sửa lỗi
- [ ] `chore` / `ci` / `docs` – cấu hình, CI, tài liệu
- [ ] Có migration database (`prisma/migrations/`)
- [ ] Có thêm/nâng thư viện (`package.json`) – đã được duyệt trước

## Checklist trước khi gộp

- [ ] `npm run lint` không lỗi
- [ ] `npm run build` thành công
- [ ] Đã mở `localhost:3000` kiểm tra bằng mắt (nếu có thay đổi giao diện)
- [ ] Đã đọc lại `git diff`, chỉ chứa file liên quan
- [ ] Không có file `.env`, mật khẩu, token trong thay đổi
- [ ] Migration (nếu có) chỉ chạy trên database local
- [ ] Commit message tiếng Anh dạng `feat: ...` / `fix: ...`
- [ ] CI xanh

## Ảnh chụp màn hình (nếu có)
