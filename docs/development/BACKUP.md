# Sao lưu & khôi phục (chuẩn bị cho G5)

Bản sao gồm **database** (đơn hàng, thực đơn, bài viết, tài khoản, nhật ký) và **thư mục ảnh** tải lên
(`storage/media` hoặc `MEDIA_STORAGE_DIR`). Thiếu một trong hai là không khôi phục được website.

> Bản sao chứa dữ liệu khách (tên, SĐT, địa chỉ của đơn chưa quá 90 ngày) → lưu nơi chỉ chủ quán / người vận hành
> truy cập được, không gửi qua chat/email, không đưa vào git (`/backups/` đã có trong `.gitignore`).

## Sao lưu – `scripts/backup/backup.sh`

```bash
DATABASE_URL='postgresql://…' MEDIA_STORAGE_DIR=/srv/photaihy/storage/media BACKUP_DIR=/srv/backups \
  bash scripts/backup/backup.sh
```

- Tạo `BACKUP_DIR/pth-YYYYmmdd-HHMMSS/` gồm `db.dump` (pg_dump dạng custom), `media.tar.gz`, `SHA256SUMS`.
- Tự xoá bản sao cũ hơn `KEEP_DAYS` ngày (mặc định 14).
- `pg_dump` phải **cùng hoặc mới hơn** Postgres trên máy chủ (17). Dùng Postgres trong Docker thì đặt
  `PG_DUMP="docker exec -i <tên container> pg_dump"` và `DATABASE_URL` theo địa chỉ bên trong container.

**Hằng ngày bằng cron** (vd. 3 giờ sáng, giờ máy chủ):

```cron
0 3 * * * cd /srv/photaihy && set -a && . ./.env && set +a && bash scripts/backup/backup.sh >> /var/log/pth-backup.log 2>&1
```

**Chép ra ngoài VPS** (bắt buộc – VPS hỏng thì bản sao trên chính VPS cũng mất): dùng dịch vụ lưu trữ chủ quán chọn
(Google Drive, S3/R2, máy khác…) với công cụ đồng bộ của dịch vụ đó. **Chưa chọn – cần chủ quán quyết định ở G5.**

## Khôi phục – `scripts/backup/restore.sh`

```bash
RESTORE_DATABASE_URL='postgresql://…/photaihy_restore_test' RESTORE_MEDIA_DIR=/tmp/media-restore-test \
  bash scripts/backup/restore.sh /srv/backups/pth-20261115-030000
```

- Kiểm tra `SHA256SUMS` trước; hỏi xác nhận (gõ `KHOI PHUC`) – `CONFIRM=yes` để bỏ qua khi chạy tự động.
- `pg_restore --clean --if-exists`: **xoá dữ liệu cũ của database đích** rồi nạp lại. Cảnh báo nếu đích trùng `DATABASE_URL`.
- Khôi phục thật (sự cố): dừng app → khôi phục vào database của app + thư mục ảnh của app → khởi động lại.

## Diễn tập khôi phục (trước khi mở web và mỗi quý)

1. Tạo database trống `photaihy_restore_test`.
2. Chạy `backup.sh`, rồi `restore.sh` vào database thử + thư mục ảnh tạm.
3. So số dòng từng bảng giữa database gốc và database thử, đếm số file ảnh.
4. Xoá database thử và thư mục tạm.

Đã diễn tập trên Docker local ngày 15/11/2026: 16/16 bảng khớp số dòng, 27/27 file ảnh khớp, SHA256 OK.
Diễn tập lần 2 ngày 04/12/2026 (khôi phục vào database production giả lập, rồi build + chạy web trên bản khôi phục –
xem `DEPLOY.md`): 21/21 bảng khớp số dòng, 312/312 file ảnh khớp, SHA256 OK.

## Theo dõi website

- `GET /api/health` → `200 {"status":"healthy","database":"ok"}` khi app và database chạy; `503` khi database lỗi
  (không trả chi tiết lỗi). Gắn vào công cụ báo sập (UptimeRobot…) hoặc Docker healthcheck ở G5.
- Lỗi máy chủ được ghi ra log dạng JSON một dòng (`src/instrumentation.ts`): thời điểm, phương thức, đường dẫn
  (không có query), route, `digest`, dòng đầu thông báo lỗi. Không ghi header, cookie, body, query.
