# Phở Tái Hỷ - Website & Management System

Hệ thống website thương hiệu và quản lý vận hành nhà hàng Phở Tái Hỷ.

## 📁 Cấu trúc dự án

```text
pho-tai-hy-website/
├── .github/              # CI/CD workflows, pull request template, issue template
├── docs/                 # Tài liệu kiến trúc, module, yêu cầu, quy trình
├── public/               # Static assets (images, icons, fonts)
├── prisma/               # Database schema, migrations, seed data
├── src/
│   ├── app/              # Next.js App Router (Public web, Admin workspace, APIs)
│   ├── modules/          # 10 Module nghiệp vụ lõi
│   ├── components/       # UI Components (ui, public, admin)
│   ├── server/           # Backend layer (db, dal, security)
│   ├── lib/              # Shared utility functions
│   └── types/            # TypeScript type definitions
├── tests/                # Automated tests (unit, integration, e2e)
└── scripts/              # CLI / scripts hỗ trợ quản trị và phát triển
```

## 🛠️ Tech Stack

- **Framework**: Next.js (App Router) + React + TypeScript
- **Database ORM**: Prisma ORM
- **Package Manager**: pnpm

