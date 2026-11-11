# Kiến trúc Hệ thống (System Architecture) - Phở Tài Hy

## 1. Ngăn xếp công nghệ (Technology Stack)

| Thành phần | Công nghệ lựa chọn | Ghi chú & Ràng buộc |
| :--- | :--- | :--- |
| **Runtime** | Node.js 24 LTS | Ổn định, hỗ trợ dài hạn |
| **Framework** | Next.js 16 (hoặc 15.x LTS) | App Router, Server Components, TypeScript Strict |
| **Styling** | Tailwind CSS | Utility-first, tối ưu tải trang di động |
| **Database** | PostgreSQL 17 | Chạy Docker local cho dev, đồng bộ phiên bản VPS |
| **ORM** | **Prisma 7.x (Ghim cứng)** | `@prisma/client@^7`, `prisma@^7`, `@prisma/adapter-pg`. Không dùng Prisma 8 RC |
| **Authentication** | **Better Auth** | Thay thế NextAuth/Auth.js; 2 vai trò RBAC (Admin, Editor) |
| **Validation** | Zod | Validate toàn diện form input và API payload |
| **Reverse Proxy** | Caddy Server | Tự động cấp và gia hạn chứng chỉ SSL Let's Encrypt |
| **Hosting** | VPS Ubuntu LTS + Docker Compose | Tách biệt môi trường dev / staging / production |

---

## 2. Kiến trúc phân tầng (Layered Architecture)

```mermaid
flowchart TD
    Client["Client (Browser / Mobile / Google Bot)"]
    
    subgraph Presentation ["Presentation Layer (src/app)"]
        PublicApp["(public) Website Router"]
        AdminApp["admin/(workspace) CMS Router"]
        APIRoute["api/ Health & Webhooks"]
    end

    subgraph Business ["Domain & Business Modules (src/modules)"]
        AuthMod["auth (Better Auth)"]
        MenuMod["menu"]
        RestMod["restaurant & branches"]
        ContentMod["content & posts"]
        MediaMod["media & uploads"]
        SeoMod["seo & schema.org"]
        AuditMod["audit logs"]
    end

    subgraph ServerLayer ["Server Layer (src/server)"]
        DAL["Data Access Layer (DAL)"]
        Security["Security & Authorization"]
        DB["Database Client (Prisma 7)"]
    end

    Database[("PostgreSQL 17 Database")]

    Client --> Presentation
    Presentation --> Business
    Business --> ServerLayer
    DAL --> DB
    Security -.-> DAL
    DB --> Database
```

---

## 3. Chiến lược kiểm thử & Vận hành

1. **Local Dev**: Docker Compose chạy PostgreSQL 17 (`docker-compose.yml`), biến môi trường dev trong `.env.local` (không commit).
2. **CI Pipeline**: Tự động chạy Lint, Type Check và Unit Test trên GitHub Actions trước khi cho phép gộp Pull Request.
3. **Backup & Recovery**: Sao lưu cơ sở dữ liệu định kỳ hằng ngày ra lưu trữ độc lập ngoài VPS; định kỳ kiểm tra khôi phục mẫu.

