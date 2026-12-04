#!/usr/bin/env bash
# Khôi phục một bản sao do backup.sh tạo. MẶC ĐỊNH CHỈ khôi phục vào database ĐÍCH chỉ định riêng (để diễn tập).
#
#   RESTORE_DATABASE_URL=postgresql://…/photaihy_restore_test \
#   RESTORE_MEDIA_DIR=/tmp/media-restore-test \
#   scripts/backup/restore.sh backups/pth-20261115-030000
#
# Biến môi trường:
#   RESTORE_DATABASE_URL  (bắt buộc) database đích – sẽ bị XOÁ dữ liệu cũ rồi nạp lại (pg_restore --clean)
#   RESTORE_MEDIA_DIR     thư mục đích cho ảnh (bỏ trống = không khôi phục ảnh)
#   PG_RESTORE            lệnh pg_restore (mặc định "pg_restore")
#   CONFIRM               đặt "yes" để bỏ câu hỏi xác nhận (khi chạy diễn tập tự động)
set -euo pipefail

SRC="${1:?Cách dùng: restore.sh <thư mục bản sao pth-…>}"
: "${RESTORE_DATABASE_URL:?Thiếu RESTORE_DATABASE_URL (database đích)}"
PG_RESTORE="${PG_RESTORE:-pg_restore}"
TARGET_URL="${RESTORE_DATABASE_URL%%\?*}"

[ -s "$SRC/db.dump" ] || { echo "Không thấy $SRC/db.dump" >&2; exit 1; }

echo "[restore] kiểm tra SHA256…"
(cd "$SRC" && sha256sum -c SHA256SUMS)

if [ -n "${DATABASE_URL:-}" ] && [ "${DATABASE_URL%%\?*}" = "$TARGET_URL" ]; then
  echo "[restore] CẢNH BÁO: database đích TRÙNG database app đang dùng – dữ liệu hiện tại sẽ bị thay thế." >&2
fi
if [ "${CONFIRM:-}" != "yes" ]; then
  # Không in chuỗi kết nối (có mật khẩu) – chỉ in tên database.
  read -r -p "Ghi đè database '${TARGET_URL##*/}' bằng $SRC? Gõ KHOI PHUC để tiếp tục: " answer
  [ "$answer" = "KHOI PHUC" ] || { echo "Đã huỷ."; exit 1; }
fi

echo "[restore] database…"
# shellcheck disable=SC2086
$PG_RESTORE --clean --if-exists --no-owner --no-privileges --exit-on-error --dbname="$TARGET_URL" < "$SRC/db.dump"

if [ -n "${RESTORE_MEDIA_DIR:-}" ] && [ -f "$SRC/media.tar.gz" ]; then
  echo "[restore] ảnh → $RESTORE_MEDIA_DIR"
  mkdir -p "$RESTORE_MEDIA_DIR"
  tar -xzf - -C "$RESTORE_MEDIA_DIR" < "$SRC/media.tar.gz"
fi

echo "[restore] xong."
