# syntax=docker/dockerfile:1.10
# Ảnh chạy production cho Phở Tài Hy (G5). Xem docs/development/DEPLOY.md.
#
# Các tầng:
#   deps    – cài đủ thư viện (cả dev) + sinh Prisma client
#   tools   – mã nguồn đầy đủ: chạy `prisma migrate deploy`, `npm run admin:create` (service `tools` trong compose)
#   builder – `next build`. Build ĐỌC DATABASE (trang công khai được dựng sẵn từ dữ liệu thật) → chuỗi kết nối
#             truyền qua build secret `database_url`, không nằm trong lịch sử ảnh
#   runner  – chỉ thư viện chạy + .next, chạy bằng user `node`

FROM node:24-bookworm-slim AS deps
WORKDIR /app
# prisma.config.ts đọc DATABASE_URL; `prisma generate` (postinstall) không kết nối nên giá trị giả là đủ.
ENV DATABASE_URL="postgresql://build:build@localhost:5432/build"
COPY package.json package-lock.json prisma.config.ts ./
COPY prisma ./prisma
RUN npm ci --no-audit --no-fund

FROM deps AS tools
COPY . .
RUN npx prisma generate

FROM tools AS builder
# NEXT_PUBLIC_* được gắn vào mã trình duyệt lúc build → đổi giá trị phải build lại.
ARG NEXT_PUBLIC_APP_URL
ARG NEXT_PUBLIC_UMAMI_WEBSITE_ID=""
ARG NEXT_PUBLIC_GOONG_MAPTILES_KEY=""
ARG SITE_ENV=""
ENV NEXT_PUBLIC_APP_URL=$NEXT_PUBLIC_APP_URL \
    NEXT_PUBLIC_UMAMI_WEBSITE_ID=$NEXT_PUBLIC_UMAMI_WEBSITE_ID \
    NEXT_PUBLIC_GOONG_MAPTILES_KEY=$NEXT_PUBLIC_GOONG_MAPTILES_KEY \
    SITE_ENV=$SITE_ENV \
    NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1
RUN test -n "$NEXT_PUBLIC_APP_URL" || (echo "Thiếu NEXT_PUBLIC_APP_URL (tên miền thật)" >&2 && exit 1)
RUN --mount=type=secret,id=database_url,env=DATABASE_URL npm run build
# Bỏ thư viện dev cho tầng chạy (không chạy lại postinstall).
RUN npm prune --omit=dev --ignore-scripts

FROM node:24-bookworm-slim AS runner
WORKDIR /app
ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    PORT=3000 \
    HOSTNAME=0.0.0.0
COPY --from=builder --chown=node:node /app/package.json /app/next.config.ts ./
COPY --from=builder --chown=node:node /app/node_modules ./node_modules
COPY --from=builder --chown=node:node /app/public ./public
COPY --from=builder --chown=node:node /app/.next ./.next
# Thư mục ảnh tải lên – gắn volume từ máy chủ (phải nằm trong bản sao lưu).
RUN mkdir -p storage/media && chown -R node:node storage
USER node
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s --start-period=30s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:3000/api/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"
CMD ["node_modules/.bin/next", "start"]
