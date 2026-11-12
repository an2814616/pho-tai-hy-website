# Quy trình làm việc với Git & GitHub (Git Workflow)

## Chu trình 8 bước triển khai tính năng

Mọi tính năng dù lớn hay nhỏ đều phải tuân thủ nghiêm ngặt chu trình sau:

1. **Cập nhật và tạo nhánh mới**:
   ```powershell
   git checkout main
   git pull origin main
   git checkout -b feat/ten-tinh-nang
   ```
2. **Yêu cầu AI lập kế hoạch (Plan Mode)**:
   - Mô tả một việc nhỏ cụ thể.
   - AI lập danh sách file thay đổi, không tự tiện cài thư viện.
3. **Phê duyệt kế hoạch**:
   - Rà soát kỹ danh sách thay đổi trước khi cho phép AI thực thi.
4. **Thực thi và kiểm tra tĩnh**:
   - Sau khi code xong, chạy `npm run lint` và `npm run build`.
5. **Kiểm tra trực quan & Diff**:
   - Mở `localhost:3000` kiểm tra chức năng.
   - Kiểm tra thay đổi bằng lệnh `git diff`.
6. **Commit có kiểm soát**:
   - Không sử dụng `git add .` mù quáng. Chỉ add đúng file liên quan:
   ```powershell
   git status
   git add src/app/...
   git commit -m "feat: mo ta ngan gon"
   ```
7. **Đẩy nhánh và mở Pull Request**:
   ```powershell
   git push -u origin feat/ten-tinh-nang
   gh pr create --fill
   ```
8. **Kiểm duyệt & Gộp vào `main`**:
   - Chạy CI bằng tay (GitHub → Actions → CI → Run workflow, chọn nhánh) và chờ xanh (Pass) – CI không tự chạy khi push / mở PR.
   - Review và gộp (Squash & Merge hoặc Rebase).
   - Xóa nhánh tính năng sau khi gộp.

