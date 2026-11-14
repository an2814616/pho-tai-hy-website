#!/usr/bin/env bash
# Sao lưu Phở Tài Hy: database (pg_dump dạng custom) + thư mục ảnh tải lên. Dùng trên VPS (G5), chạy hằng ngày bằng cron.
#
# Biến môi trường:
#   DATABASE_URL       (bắt buộc) chuỗi kết nối Postgres – cùng giá trị app dùng; phần "?…" (vd. ?schema=public) được bỏ
#   MEDIA_STORAGE_DIR  thư mục ảnh (mặc định ./storage/media)
#   BACKUP_DIR         nơi lưu bản sao (mặc định ./backups) – NÊN chép tiếp ra ngoài VPS (xem docs/development/BACKUP.md)
#   KEEP_DAYS          giữ bản sao bao nhiêu ngày (mặc định 14)
#   PG_DUMP            lệnh pg_dump (mặc định "pg_dump"; phiên bản phải >= phiên bản máy chủ Postgres 17)
#
# Kết quả: BACKUP_DIR/pth-YYYYmmdd-HHMMSS/{db.dump, media.tar.gz, SHA256SUMS}
set -euo pipefail

: "${DATABASE_URL:?Thiếu DATABASE_URL}"
MEDIA_STORAGE_DIR="${MEDIA_STORAGE_DIR:-./storage/media}"
BACKUP_DIR="${BACKUP_DIR:-./backups}"
KEEP_DAYS="${KEEP_DAYS:-14}"
PG_DUMP="${PG_DUMP:-pg_dump}"

DB_URL="${DATABASE_URL%%\?*}" # pg_dump không hiểu tham số riêng của Prisma như ?schema=public
STAMP="$(date +%Y%m%d-%H%M%S)"
TARGET="$BACKUP_DIR/pth-$STAMP"
umask 077 # bản sao chứa dữ liệu khách → chỉ chủ sở hữu đọc được
mkdir -p "$TARGET"

echo "[backup] database → $TARGET/db.dump"
# shellcheck disable=SC2086 # PG_DUMP có thể là lệnh nhiều từ (vd. "docker exec -i <container> pg_dump")
$PG_DUMP --format=custom --no-owner --no-privileges --dbname="$DB_URL" > "$TARGET/db.dump"
if [ ! -s "$TARGET/db.dump" ]; then
  echo "[backup] LỖI: db.dump rỗng" >&2
  exit 1
fi

if [ -d "$MEDIA_STORAGE_DIR" ]; then
  echo "[backup] ảnh $MEDIA_STORAGE_DIR → $TARGET/media.tar.gz"
  tar -czf - -C "$MEDIA_STORAGE_DIR" . > "$TARGET/media.tar.gz" # qua pipe: tên file có "C:" không bị hiểu là máy từ xa
else
  echo "[backup] CẢNH BÁO: không thấy thư mục ảnh $MEDIA_STORAGE_DIR – bỏ qua" >&2
fi

(cd "$TARGET" && sha256sum ./* > SHA256SUMS)

# Xoá bản sao cũ hơn KEEP_DAYS ngày (chỉ thư mục do script này tạo).
find "$BACKUP_DIR" -maxdepth 1 -type d -name 'pth-*' -mtime "+$KEEP_DAYS" -print -exec rm -rf {} + || true

echo "[backup] xong: $TARGET ($(du -sh "$TARGET" | cut -f1))"
