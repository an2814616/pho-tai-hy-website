#!/usr/bin/env bash
# Triển khai / cập nhật website trên VPS (G5). Chạy trong thư mục repo trên VPS (vd. /srv/photaihy):
#   bash scripts/deploy/deploy.sh
#
# Thứ tự: database chạy → migrate → build (đọc database thật) → khởi động lại web + Caddy → kiểm tra /api/health.
# Web cũ vẫn chạy trong lúc build; chỉ gián đoạn vài giây khi thay container.
set -euo pipefail

cd "$(dirname "$0")/../.."
[ -f .env ] || { echo "Thiếu file .env (mẫu: deploy/production.env.example)" >&2; exit 1; }
set -a
# shellcheck disable=SC1091
. ./.env
set +a
: "${DOMAIN:?Thiếu DOMAIN trong .env}"
: "${POSTGRES_PASSWORD:?Thiếu POSTGRES_PASSWORD trong .env}"

COMPOSE=(docker compose -f compose.prod.yml)
export BUILD_DATABASE_URL="postgresql://photaihy:${POSTGRES_PASSWORD}@127.0.0.1:5432/photaihy?schema=public"

# Thư mục ảnh thuộc user node (uid 1000) trong container.
mkdir -p storage/media
if [ "$(stat -c %u storage/media)" != "1000" ]; then
  chown -R 1000:1000 storage/media 2>/dev/null || sudo chown -R 1000:1000 storage/media
fi

echo "[deploy] database"
"${COMPOSE[@]}" up -d --wait db

echo "[deploy] migrate"
"${COMPOSE[@]}" run --rm --build tools npx prisma migrate deploy

echo "[deploy] build web"
"${COMPOSE[@]}" build web

echo "[deploy] khởi động web + caddy"
"${COMPOSE[@]}" up -d --wait web caddy

echo "[deploy] kiểm tra"
"${COMPOSE[@]}" exec -T web node -e "fetch('http://127.0.0.1:3000/api/health').then(async r=>{console.log(r.status, await r.text());process.exit(r.ok?0:1)})"
docker image prune -f >/dev/null
echo "[deploy] xong – mở https://${DOMAIN}"
