# Phở Tài Hy - Website & Management System

Hệ thống website thương hiệu và quản lý vận hành nhà hàng Phở Tài Hy.

## 📁 Cấu trúc dự án

```text
pho-tai-hy-website/
├── .github/              # CI/CD workflows, pull request template, issue template
├── docs/                 # Tài liệu kiến trúc, module, yêu cầu, quy trình
├── public/               # Static assets (images, icons, fonts)
├── prisma/               # Database schema, migrations, seed data
├── src/
│   ├── app/              # Next.js App Router: (vi), (en) website, (admin) CMS, sitemap/robots, media, api
│   ├── components/       # public/ (website), admin/ (CMS)
│   ├── generated/        # Prisma Client (tự sinh, không commit)
│   ├── server/           # Chỉ chạy trên server: db, auth, dal (đọc dữ liệu), schemas Zod, audit, media, seo
│   ├── lib/              # Hàm dùng chung server + client (i18n, giờ mở cửa, slug, media)
│   └── proxy.ts          # Chặn sớm /admin khi chưa đăng nhập
├── tests/                # (chưa có test runner – xem docs/HANDOFF.md)
└── scripts/              # create-admin.ts (tạo tài khoản CMS)
```

## 🛠️ Tech Stack

- **Runtime**: Node.js 24 LTS
- **Framework**: Next.js 16 (App Router, Turbopack) + React 19 + TypeScript strict
- **Styling**: Tailwind CSS 4 (`@tailwindcss/postcss`)
- **Database**: PostgreSQL 17 (Docker khi dev)
- **ORM**: Prisma 7 (ghim `^7`, driver adapter `@prisma/adapter-pg`) – không dùng Prisma 8
- **Xác thực**: Better Auth
- **Validation**: Zod
- **Package Manager**: npm (`package-lock.json`)

## 🚀 Chạy dự án trên máy local

Yêu cầu: Node.js 24 LTS, Docker Desktop.

```powershell
# 1. Cài thư viện (tự chạy `prisma generate` sau khi cài)
npm ci

# 2. Tạo file môi trường từ mẫu rồi điền giá trị (KHÔNG commit .env)
copy .env.example .env

# 3. Bật PostgreSQL 17 trong Docker (cổng host 5433)
docker compose up -d

# 4. Áp dụng migration lên database local
npx prisma migrate dev

# 5. Chạy web tại http://localhost:3000
npm run dev
```

> Docker Postgres dùng cổng **5433** để tránh trùng với PostgreSQL cài sẵn trên Windows (cổng 5432).

## 📜 Lệnh thường dùng

| Lệnh | Mục đích |
| --- | --- |
| `npm run dev` | Chạy môi trường phát triển |
| `npm run lint` | Kiểm tra ESLint |
| `npm run build` | Build production (kèm kiểm tra TypeScript) |
| `npm run db:migrate` | Tạo/áp dụng migration (chỉ DB local) |
| `npm run db:generate` | Sinh lại Prisma Client |
| `npm run db:studio` | Mở Prisma Studio xem dữ liệu local |

## 📚 Tài liệu

- Lộ trình: `Lộ trình triển khai Website & CMS Phở Tài Hy.md`
- Kiến trúc: `docs/architecture/`
- Yêu cầu: `docs/requirements/`
- Quy trình Git & quy tắc cho AI agent: `docs/development/`, `CLAUDE.md`, `AGENTS.md`
