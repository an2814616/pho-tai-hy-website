# Lộ trình triển khai Website & CMS Phở Tài Hy

Nov 12, 2026 · @Tài Tự Lo

## Tóm tắt

Nền tảng Git/GitHub đã xong, nhưng kế hoạch cũ chưa thể bắt đầu code an toàn: còn thiếu 4 việc chặn đường. Đó là (1) bảo vệ repo và tài khoản, (2) dựng môi trường chạy được (Node, PostgreSQL local, khung Next.js), (3) file luật `CLAUDE.md` để Claude Code không tự ý làm, và (4) chốt phạm vi website với chủ quán.

Kế hoạch cũ cũng có 3 điểm kỹ thuật cần sửa sau khi xác minh: **Auth.js không còn nên dùng cho dự án mới**, **PostgreSQL MCP bản gốc đã bị khai tử và có lỗ hổng**, và **lệnh cài MCP trên Windows cần cú pháp riêng**. Chi tiết ở các mục bên dưới.

Lộ trình mới gồm 7 giai đoạn G0–G6, mỗi giai đoạn có tiêu chí hoàn thành rõ ràng. Mục cuối cùng là danh sách việc làm ngay tối nay, khoảng 2–3 giờ.

## Lỗ hổng trong kế hoạch cũ

Kế hoạch cũ đúng về định hướng nhưng có 14 lỗ hổng, trong đó 5 lỗ hổng mức Cao phải xử lý trước khi viết dòng code đầu tiên.

| # | Lỗ hổng | Rủi ro nếu bỏ qua | Cách khắc phục | Mức | Làm ở |
| --- | --- | --- | --- | --- | --- |
| 1 | Repo có vẻ đang **công khai** (public) | Lộ cấu trúc hệ thống, lỡ tay đẩy `.env` là lộ mật khẩu DB | Chuyển sang Private (miễn phí); bật 2FA, Secret scanning, Push protection | Cao | G0 |
| 2 | Repo nằm trong **tài khoản cá nhân** `an2814616` | Trái nguyên tắc "tài sản thuộc nhà hàng"; người rời đi mang theo quyền | Tạo GitHub Organization bằng email của nhà hàng, chuyển repo vào; tối thiểu 2 Owner | Cao | G0 |
| 3 | Chưa có quy tắc ràng buộc Claude Code | Nguyên tắc "không để AI tự ý" chỉ nằm trên giấy | Tạo `CLAUDE.md` + `.claude/settings.json` chặn đọc `.env`, chặn `git push`, bắt dùng Plan mode | Cao | G0 |
| 4 | Chưa cài Node.js, Docker, chưa có khung Next.js | Chưa thể chạy được gì; "bộ khung repository" thực chất còn trống | Cài Node 24 LTS, Docker Desktop, VS Code; tạo khung bằng `create-next-app` | Cao | G0 |
| 5 | Chưa chốt phạm vi website với chủ quán | Làm xong mới phát hiện thiếu đặt bàn, thiếu tiếng Anh, sai menu | Buổi chốt yêu cầu + danh sách nội dung (mục G1) | Cao | G1 |
| 6 | Auth.js "cần xác minh" | Dùng thư viện đã vào chế độ bảo trì | Thay bằng **Better Auth** (xem mục kế tiếp) | Trung bình | G0 |
| 7 | Chưa ghim phiên bản Prisma | `npm install prisma` hiện cài **Prisma 8 bản RC**, khác hoàn toàn cách dùng | Ghim `prisma@7` và `@prisma/client@7` trong `package.json` | Trung bình | G0 |
| 8 | PostgreSQL MCP bản gốc | Đã bị khai tử, có lỗ hổng SQL injection vượt qua chế độ chỉ-đọc | Không cài; dùng Prisma Studio. Nếu thật cần, dùng bản thay thế + tài khoản DB chỉ-đọc, chỉ DB local | Trung bình | G2 |
| 9 | Lệnh cài MCP chưa tính đến Windows | MCP dùng `npx` báo "Failed to connect" | Dùng `cmd /c npx …` hoặc kết nối dạng HTTP (lệnh ở G0) | Trung bình | G0 |
| 10 | Quy trình Git đẩy thẳng lên `main` với `git add .` | Đẩy nhầm file rác, file bí mật; không có điểm kiểm duyệt | Làm trên nhánh `feat/...`, mở Pull Request, tự duyệt rồi mới gộp | Trung bình | G0 |
| 11 | Không tách môi trường dev / staging / production | Thử nghiệm làm hỏng dữ liệu thật | 3 môi trường, 3 database, 3 file biến môi trường riêng | Trung bình | G2 |
| 12 | Chưa có kế hoạch triển khai, sao lưu, giám sát, tên miền, SSL | Website sập hoặc mất dữ liệu mà không biết | Giai đoạn G5 riêng: Caddy/Nginx, sao lưu hằng ngày ra ngoài VPS, giám sát uptime | Trung bình | G5 |
| 13 | Chưa xét yếu tố pháp lý | Thu thập SĐT khách khi đặt bàn mà không có chính sách bảo vệ dữ liệu | Chính sách quyền riêng tư + ô đồng ý theo Luật BVDLCN 2025 | Trung bình | G1, G5 |
| 14 | Không có mốc thời gian, tiêu chí hoàn thành, ngân sách | Dự án kéo dài vô hạn | Mỗi giai đoạn có tiêu chí "xong" và một cổng kiểm duyệt (mục G2–G6) | Thấp | Toàn bộ |

Ngoài ra, câu "không đưa `.env` vào repository **công khai**" nên sửa thành "vào **bất kỳ** repository nào", kể cả repo riêng tư.

## Công nghệ đã xác minh (bản chốt)

Giữ nguyên định hướng cũ, chỉ đổi 2 điểm: **Better Auth thay Auth.js**, và **ghim Prisma 7** thay vì để mặc định. Các phiên bản dưới đây đã kiểm tra đến ngày 12/11/2026.

| Thành phần | Chốt dùng | Lý do / lưu ý | Nguồn |
| --- | --- | --- | --- |
| Node.js | 24 LTS | Bản LTS được khuyên dùng rộng rãi, hỗ trợ tới khoảng 4/2028; Node 26 vừa vào LTS cuối 10/2026, có thể nâng sau | [Node.js](https://tech-insider.org/nodejs-lts-24-vs-26-vs-22-which-version-2026/) |
| Next.js | 16.x (bản mới nhất) | Next.js 15 đã hết hỗ trợ 21/10/2026. Next.js phát hành bản vá bảo mật **hằng tháng** → phải cập nhật định kỳ | [Next.js blog](https://nextjs.org/blog), [Next 15 LTS](https://versionlog.com/nextjs/15/) |
| ORM | **Prisma 7.x, ghim cứng** | Prisma 8 vẫn là bản RC, đổi toàn bộ cách viết (không còn `schema.prisma`, `generate`, `migrate dev`). Prisma 7 được hỗ trợ 18 tháng sau khi 8 ra bản chính thức | [Prisma release status](https://www.prisma.io/docs/orm/release-status) |
| Xác thực | **Better Auth** | Auth.js đã chuyển sang đội Better Auth từ 9/2025, chỉ còn vá bảo mật; chính đội này khuyên dự án mới dùng Better Auth | [Better Auth](https://better-auth.com/blog/authjs-joins-better-auth) |
| Database | PostgreSQL 17 (Docker khi dev) | Chạy local bằng Docker Desktop, cùng phiên bản với VPS | — |
| Validation / UI | Zod, Tailwind CSS | Không đổi | — |
| Hosting | VPS Ubuntu LTS + Docker Compose + Caddy | Caddy tự cấp và gia hạn SSL; chốt nhà cung cấp ở G1 | — |

### Ba "bẫy" kỹ thuật cần ghi nhớ

1. **Prisma**: lệnh `npx prisma init` hoặc `npm install prisma` không kèm số phiên bản sẽ cài Prisma 8 RC. Luôn dùng `prisma@7`. Prisma 7 dùng file `prisma.config.ts`, driver adapter `@prisma/adapter-pg`, và đọc `.env` qua `dotenv` ([changelog v7](https://www.prisma.io/changelog/2025-11-19)).
2. **Tài liệu cho AI**: Context7 và tài liệu Prisma hiện mặc định trả về Prisma 8. Phải ghi rõ trong `CLAUDE.md` rằng dự án dùng Prisma 7, tra tài liệu tại `prisma.io/docs/orm/v7`.
3. **MCP trên Windows**: `npx` là file `.cmd`, Claude Code không khởi chạy trực tiếp được → bọc bằng `cmd /c` ([lỗi đã ghi nhận](https://claudeissues.com/issue/68221-bug-windows-npx-based-mcp-plugin-servers-fail-to-connect-spawn-einval-from-cmd-s)).

### MCP: chốt lại danh sách

| MCP | Quyết định | Ghi chú |
| --- | --- | --- |
| Context7 | Cài ngay (G0) | Kết nối dạng HTTP, không cần `npx` ([hướng dẫn](https://github.com/2511319/context7)) |
| Playwright | Cài ở G0, dùng từ G3 | Bọc `cmd /c` trên Windows |
| GitHub | **Ưu tiên `gh` CLI** thay MCP | `gh` đơn giản hơn, không cần token dán vào cấu hình. Nếu vẫn muốn MCP: token fine-grained chỉ cho 1 repo, scope `user` ([hướng dẫn](https://dev.classmethod.jp/en/articles/github-remote-mcp-ga)) |
| PostgreSQL | **Không cài** bản `@modelcontextprotocol/server-postgres` | Đã bị khai tử 7/2025, có lỗ hổng SQL injection ([Datadog](https://securitylabs.datadoghq.com/articles/mcp-vulnerability-case-study-SQL-injection-in-the-postgresql-mcp-server/)). Dùng Prisma Studio; tuyệt đối không nối MCP với DB production |

## G0 – Hoàn thiện môi trường (2–3 buổi)

G0 xong khi: repo riêng tư thuộc tổ chức của nhà hàng, `npm run dev` mở được trang Next.js trống, PostgreSQL chạy trong Docker, Claude Code đọc được `CLAUDE.md` và 2 MCP báo Connected. Làm theo đúng thứ tự 5 nhóm dưới đây.

### Nhóm 1 – Bảo vệ tài khoản và repo (làm trước tiên)

- [ ] Bật xác thực 2 lớp (2FA) cho GitHub và tài khoản Claude
- [ ] Tạo email chung của nhà hàng (ví dụ `tech@...`) dùng cho mọi tài khoản hạ tầng
- [ ] Tạo GitHub Organization (gói Free) bằng email đó, thêm anh làm Owner thứ hai
- [ ] Chuyển repo `pho-tai-hy-website` vào Organization (Settings → Transfer)
- [ ] Đổi repo sang **Private** (Settings → Danger Zone → Change visibility)
- [ ] Bật Secret scanning và Push protection nếu gói tài khoản cho phép
- [ ] Lưu toàn bộ mật khẩu vào một trình quản lý mật khẩu (Bitwarden, 1Password…)

### Nhóm 2 – Cài công cụ trên Windows

Chạy trong PowerShell (quyền thường), từng dòng một:

```powershell
winget install OpenJS.NodeJS.LTS
winget install Docker.DockerDesktop
winget install GitHub.cli
winget install Microsoft.VisualStudioCode
```

Đóng và mở lại PowerShell, rồi kiểm tra:

```powershell
node -v        # cần v24.x trở lên
npm -v
docker --version
gh auth login  # chọn GitHub.com → HTTPS → Login with a web browser
```

- [ ] Node, Docker, gh, VS Code đều chạy được
- [ ] Docker Desktop đã mở và báo "Engine running"
- [ ] Claude Code đăng nhập thành công: chạy `claude`, gõ `/status` thấy tài khoản Pro

### Nhóm 3 – Tạo khung dự án

Làm trên nhánh riêng, không đụng `main`:

```powershell
cd E:\photaihy
git pull
git checkout -b chore/scaffold
npx create-next-app@latest .
```

Khi được hỏi, chọn: TypeScript **Yes**, ESLint **Yes**, Tailwind **Yes**, thư mục `src/` **Yes**, App Router **Yes**, alias `@/*`. Nếu báo thư mục không trống, tạm chuyển `README.md` ra ngoài rồi chạy lại.

Tạo thêm file `.gitattributes` ở gốc dự án để tránh lỗi xuống dòng giữa Windows và VPS Linux:

```
* text=auto eol=lf
*.ps1 text eol=crlf
```

Tạo file `docker-compose.yml` cho database local:

```yaml
services:
  db:
    image: postgres:17
    restart: unless-stopped
    environment:
      POSTGRES_USER: photaihy
      POSTGRES_PASSWORD: dev_only_password
      POSTGRES_DB: photaihy_dev
    ports:
      - "5432:5432"
    volumes:
      - pgdata:/var/lib/postgresql/data
volumes:
  pgdata:
```

```powershell
docker compose up -d
npm run dev   # mở http://localhost:3000
```

- [ ] Trang Next.js mặc định hiện ở `localhost:3000`
- [ ] `docker compose ps` thấy `db` trạng thái running
- [ ] Tạo `.env.example` (chỉ tên biến, không giá trị thật) và đảm bảo `.gitignore` có dòng `.env*` kèm `!.env.example`

### Nhóm 4 – Luật cho Claude Code

Đây là bước biến nguyên tắc "không để AI tự ý" thành ràng buộc thật. Tạo `CLAUDE.md` ở gốc dự án:

```markdown
# Phở Tài Hy – Website & CMS

## Bối cảnh
Website chính thức + CMS riêng cho nhà hàng Phở Tài Hy. Trả lời bằng tiếng Việt.

## Công nghệ (KHÔNG tự ý thay đổi)
- Node 24 LTS, Next.js 16 (App Router, src/), TypeScript strict, Tailwind
- PostgreSQL 17, **Prisma 7** (ghim prisma@7, @prisma/client@7, @prisma/adapter-pg).
  KHÔNG dùng Prisma 8. Tài liệu: https://www.prisma.io/docs/orm/v7
- Xác thực: Better Auth (không dùng Auth.js/NextAuth)
- Validation: Zod cho mọi dữ liệu vào từ form và API

## Quy tắc làm việc
1. Luôn trình bày kế hoạch và danh sách file sẽ sửa, CHỜ anh Tài đồng ý rồi mới làm.
2. Không cài thêm thư viện, không đổi kiến trúc, không mở rộng phạm vi khi chưa hỏi.
3. Mỗi lần chỉ làm một việc nhỏ; chạy `npm run lint` và `npm run build` trước khi báo xong.
4. Không đọc, in ra hay sửa file .env. Không đưa bí mật vào code.
5. Chỉ chạy migration trên database local. Không kết nối database staging/production.
6. Không tự `git push`. Commit message tiếng Anh, dạng `feat: ...`, `fix: ...`.

## Lệnh
- Dev: `npm run dev` · Lint: `npm run lint` · Build: `npm run build`
- Database local: `docker compose up -d`
```

Tạo `.claude/settings.json` để chặn ở mức kỹ thuật (file này được commit cùng repo):

```json
{
  "permissions": {
    "defaultMode": "plan",
    "deny": [
      "Read(./.env)",
      "Read(./.env.local)",
      "Read(./.env.production)",
      "Bash(git push:*)",
      "Bash(npx prisma migrate reset:*)"
    ],
    "ask": [
      "Bash(npm install:*)",
      "Bash(git commit:*)"
    ]
  }
}
```

`defaultMode: plan` khiến mỗi phiên Claude Code mở ra ở chế độ lập kế hoạch, chỉ đọc và đề xuất. Anh nhấn `Shift+Tab` để cho phép thực thi khi đã đồng ý.

- [ ] `CLAUDE.md` và `.claude/settings.json` đã tạo
- [ ] Mở `claude`, hỏi "Dự án này dùng phiên bản Prisma nào?" → trả lời đúng Prisma 7

### Nhóm 5 – Cài MCP

Chạy ngoài Claude Code, trong thư mục dự án:

```powershell
claude mcp add --transport http context7 https://mcp.context7.com/mcp
claude mcp add playwright -- cmd /c npx -y @playwright/mcp@latest
claude mcp list
```

- [ ] `claude mcp list` báo cả hai **Connected**
- [ ] Trong Claude Code, gõ `/mcp` thấy context7 và playwright
- [ ] Commit nhánh `chore/scaffold`, `git push -u origin chore/scaffold`, mở Pull Request bằng `gh pr create`, tự đọc lại rồi gộp vào `main`

## G1 – Phạm vi và thiết kế (1–2 tuần, chưa viết code tính năng)

G1 xong khi có 6 tài liệu được anh duyệt và lưu trong thư mục `docs/` của repo: yêu cầu, sơ đồ trang, phác thảo giao diện, mô hình dữ liệu, danh sách nội dung, và nhật ký quyết định. Đề xuất phạm vi dưới đây là điểm xuất phát để chốt, không phải bản cuối.

### Phạm vi đề xuất

| Phần | Nội dung | Bản đầu (MVP) |
| --- | --- | --- |
| Trang chủ | Hình ảnh chủ đạo, món nổi bật, chi nhánh gần nhất, nút gọi điện / chỉ đường | Có |
| Thực đơn | Danh mục, món, giá (VNĐ), ảnh, mô tả, nhãn "hết món" / "món mới" | Có |
| Chi nhánh | Địa chỉ, giờ mở cửa, bản đồ, SĐT, ảnh quán | Có |
| Giới thiệu | Câu chuyện thương hiệu Phở Tài Hy | Có |
| Tin tức & khuyến mãi | Bài viết, chương trình có ngày bắt đầu/kết thúc | Có |
| Chính sách quyền riêng tư | Bắt buộc nếu thu thập dữ liệu khách | Có |
| Liên hệ / đặt bàn | Form gửi về CMS, thông báo qua email hoặc Zalo | Chốt ở G1 |
| Tiếng Anh | Song ngữ vi/en cho khách du lịch | Chốt ở G1 |
| Đặt món, thanh toán online | Giỏ hàng, cổng thanh toán | Sau MVP |
| Tuyển dụng | Vị trí đang tuyển, nhận hồ sơ | Sau MVP |

### Module CMS

| Module | Chức năng chính | Bản đầu (MVP) |
| --- | --- | --- |
| Đăng nhập & phân quyền | Better Auth; 2 vai trò: Chủ (toàn quyền) và Biên tập (sửa nội dung); không cho tự đăng ký | Có |
| Thực đơn | Thêm/sửa món, sắp xếp, ẩn/hiện, đánh dấu hết món | Có |
| Chi nhánh | Thông tin, giờ mở cửa, ngày nghỉ lễ | Có |
| Bài viết & khuyến mãi | Soạn thảo, ảnh bìa, lịch đăng, nháp/đã đăng | Có |
| Thư viện ảnh | Tải lên, tự nén và tạo nhiều kích cỡ | Có |
| Cấu hình chung | Tên, logo, mạng xã hội, SEO mặc định | Có |
| Nhật ký thay đổi | Ai sửa gì, lúc nào | Có |
| Hộp thư đặt bàn / liên hệ | Danh sách yêu cầu, trạng thái xử lý | Nếu chốt có đặt bàn |

### Mô hình dữ liệu sơ bộ

Các bảng chính: `User`, `Session`, `Account` (do Better Auth tạo), `Branch`, `MenuCategory`, `MenuItem`, `Post`, `Promotion`, `MediaAsset`, `SiteSetting`, `AuditLog`, và `Reservation` nếu có đặt bàn. Giá lưu bằng số nguyên VNĐ, không dùng số thập phân. Nếu chốt song ngữ, các trường văn bản cần thiết kế cho 2 ngôn ngữ ngay từ đầu, vì sửa sau rất tốn công.

### Các quyết định phải chốt trong G1

| Quyết định | Phương án | Ảnh hưởng |
| --- | --- | --- |
| Số chi nhánh, giá có khác nhau giữa chi nhánh không | Một bảng giá chung / giá riêng từng chi nhánh | Cấu trúc bảng `MenuItem` |
| Có đồng bộ thực đơn từ phần mềm bán hàng (POS) không | Nhập tay trong CMS / đồng bộ tự động | Thêm cả một module tích hợp |
| Song ngữ | Chỉ tiếng Việt / vi + en | Thiết kế dữ liệu và URL |
| Đặt bàn online | Không / form đơn giản / có xác nhận | Pháp lý dữ liệu cá nhân, module mới |
| Nơi lưu ảnh | Ổ đĩa VPS / dịch vụ lưu trữ đối tượng (Cloudflare R2, S3) | Sao lưu, tốc độ tải ảnh |
| Vị trí VPS | Việt Nam / Singapore | Tốc độ trong nước, giá, thủ tục |
| Tên miền | `.vn` / `.com` | Đăng ký đứng tên doanh nghiệp |

### SEO và khách tìm quán

Phần lớn khách tìm quán ăn trên điện thoại qua Google Maps, nên website phải thiết kế ưu tiên di động. Cần có: dữ liệu cấu trúc `Restaurant` và `Menu` (schema.org), sitemap, ảnh chia sẻ mạng xã hội, nút gọi điện và Zalo, và liên kết hồ sơ Google Business của từng chi nhánh.

### Pháp lý cần lưu ý

- **Dữ liệu cá nhân**: [Luật Bảo vệ dữ liệu cá nhân 2025](https://www.pwc.com/vn/vn/publications/legal-news-brief/250811-personal-data-protection-law.html) có hiệu lực từ 1/1/2026, hướng dẫn bởi [Nghị định 356/2025/NĐ-CP](https://thuvienphapluat.vn/phap-luat-nha-dat/toan-van-nghi-dinh-3562025ndcp-huong-dan-luat-bao-ve-du-lieu-ca-nhan-13670.html) thay cho Nghị định 13/2023. Nếu form đặt bàn thu tên và SĐT khách, cần chính sách quyền riêng tư, ô đồng ý rõ ràng, và chỉ thu đúng dữ liệu cần thiết.
- **Thương mại điện tử**: chỉ phát sinh nếu có đặt món, thanh toán online. Khi đến bước đó, cần kiểm tra lại nghĩa vụ thông báo website với Bộ Công Thương tại thời điểm triển khai.
- Mình không phải luật sư; nên nhờ kế toán hoặc luật sư của công ty rà lại trước khi go-live.

### Việc chạy song song: chuẩn bị nội dung

Nội dung thật thường là nút thắt lớn nhất của website nhà hàng. Nên bắt đầu ngay trong G1: chụp ảnh món (nền thống nhất, ánh sáng tự nhiên), chốt bảng giá, viết mô tả món, câu chuyện thương hiệu, logo bản vector, ảnh từng chi nhánh.

## Lộ trình G0–G6

Từ hôm nay đến go-live mất khoảng 8–12 tuần nếu làm đều; cổng quan trọng nhất là G5: chưa khôi phục thử thành công từ bản sao lưu thì chưa mở website cho khách.

&#91;embedded content: lộ trình G0–G6 · 6 cổng kiểm duyệt\]

Mỗi giai đoạn chỉ bắt đầu khi giai đoạn trước đã qua cổng. G3 đặt người dùng thật (chủ quán) làm thước đo, vì CMS mà chủ quán không tự dùng được thì dự án coi như chưa xong.

## Quy tắc làm việc với Claude Code và Git

Mỗi tính năng đi qua cùng một vòng 8 bước; không bước nào được bỏ, kể cả khi việc nhỏ. Vòng này thay cho mục "Quy trình làm việc với GitHub" trong bản tổng kết cũ.

1. Cập nhật và tạo nhánh mới cho đúng một việc:

   ```powershell
   cd E:\photaihy
   git checkout main
   git pull
   git checkout -b feat/menu-list
   ```
2. Mở `claude` (tự vào Plan mode), mô tả **một** việc nhỏ, làm được trong khoảng 1 giờ.
3. Đọc kế hoạch Claude đề xuất: file nào bị sửa, có cài thêm thư viện không. Sửa lại nếu cần, rồi mới đồng ý.
4. Nhấn `Shift+Tab` cho phép thực thi. Claude làm xong phải chạy `npm run lint` và `npm run build`.
5. Anh tự mở `localhost:3000` kiểm tra bằng mắt; xem thay đổi bằng `git diff`.
6. Commit có kiểm soát, không dùng `git add .` mù:

   ```powershell
   git status
   git add src/app/menu
   git commit -m "feat: menu list page"
   ```
7. Đẩy nhánh và mở Pull Request: `git push -u origin feat/menu-list` rồi `gh pr create --fill`. Chỉ gộp khi CI xanh (từ G2).
8. Gộp vào `main` trên GitHub, xóa nhánh, gõ `/clear` trong Claude Code trước khi sang việc mới.

### Câu lệnh mẫu để giao việc cho Claude Code

```
Đọc CLAUDE.md và docs/. Việc cần làm: tạo trang /thuc-don hiển thị danh sách
món theo danh mục, dữ liệu lấy từ bảng MenuItem. Chưa làm phần CMS.
Hãy lập kế hoạch: liệt kê file sẽ tạo/sửa, không cài thêm thư viện.
Chờ tôi đồng ý rồi mới viết code.
```

### Năm điều không bao giờ làm

- Cho Claude Code, MCP hay bất kỳ công cụ AI nào kết nối database production
- Dán mật khẩu, token, nội dung `.env` vào khung chat với AI
- Gộp Pull Request khi build hoặc CI đang lỗi
- Chạy `prisma migrate reset` ở bất kỳ đâu ngoài máy local
- Để một phiên Claude Code làm nhiều việc không liên quan cùng lúc

### Về hạn mức Claude Pro

Claude Code dùng chung hạn mức với gói Pro, nên chia việc nhỏ và dùng `/clear` giữa các việc sẽ giúp dùng được lâu hơn trong ngày. Nếu thường xuyên hết hạn mức ở G3–G4, có thể cân nhắc nâng gói vào giai đoạn đó.

## Bắt đầu ngay

Buổi đầu tiên (khoảng 2–3 giờ) chỉ làm Nhóm 1 và Nhóm 2 của G0; buổi thứ hai làm Nhóm 3 đến Nhóm 5. Không bắt đầu G2 khi chưa có câu trả lời cho các câu hỏi ở dưới.

### Buổi 1

- [ ] Bật 2FA cho GitHub và Claude
- [ ] Tạo email chung của nhà hàng, tạo GitHub Organization, chuyển repo vào, đổi sang Private
- [ ] Cài Node.js, Docker Desktop, GitHub CLI, VS Code bằng `winget`
- [ ] `gh auth login` và xác nhận Claude Code đăng nhập được (`/status`)

### Buổi 2

- [ ] Tạo khung Next.js trên nhánh `chore/scaffold`, thêm `.gitattributes`, `docker-compose.yml`, `.env.example`
- [ ] Tạo `CLAUDE.md` và `.claude/settings.json`
- [ ] Cài Context7 và Playwright MCP, kiểm tra Connected
- [ ] Mở Pull Request đầu tiên và gộp vào `main`

### Câu hỏi cần chủ quán trả lời trước G1

- [ ] Phở Tài Hy có bao nhiêu chi nhánh? Giá có khác nhau giữa các chi nhánh không?
- [ ] Có cần khách đặt bàn trên website không? Đặt món giao tận nơi sẽ tự làm hay chỉ dẫn link sang ứng dụng giao đồ ăn?
- [ ] Có cần bản tiếng Anh không?
- [ ] Ai sẽ là người cập nhật thực đơn và bài viết hằng ngày?
- [ ] Đã có tên miền, logo bản gốc, ảnh món chất lượng tốt chưa?
- [ ] Quán đang dùng phần mềm bán hàng (POS) nào, có muốn thực đơn trên web tự cập nhật theo không?
- [ ] Ngân sách hằng tháng cho VPS, tên miền, lưu trữ ảnh là bao nhiêu?
- [ ] Có mốc ra mắt mong muốn không? Nếu muốn kịp trước Tết Đinh Mùi (khoảng 6/2/2027), với lộ trình 8–12 tuần thì phải chốt xong G1 trước cuối tháng 11/2026.

### Nguồn đã tham khảo

- [Auth.js chuyển sang Better Auth (GitHub)](https://github.com/nextauthjs/next-auth/discussions/13252)
- [Thông báo của Better Auth](https://better-auth.com/blog/authjs-joins-better-auth)
- [Prisma ORM release status](https://www.prisma.io/docs/orm/release-status)
- [Prisma 7 changelog](https://www.prisma.io/changelog/2025-11-19)
- [Next.js blog](https://nextjs.org/blog)
- [Next.js 15 LTS – versionlog](https://versionlog.com/nextjs/15/)
- [Node.js LTS 22 / 24 / 26](https://tech-insider.org/nodejs-lts-24-vs-26-vs-22-which-version-2026/)
- [Lỗ hổng Postgres MCP – Datadog Security Labs](https://securitylabs.datadoghq.com/articles/mcp-vulnerability-case-study-SQL-injection-in-the-postgresql-mcp-server/)
- [Lỗi npx MCP trên Windows](https://claudeissues.com/issue/68221-bug-windows-npx-based-mcp-plugin-servers-fail-to-connect-spawn-einval-from-cmd-s)
- [GitHub MCP với Claude Code](https://dev.classmethod.jp/en/articles/github-remote-mcp-ga)
- [Context7 MCP](https://github.com/2511319/context7)
- [Luật BVDLCN 2025 – PwC](https://www.pwc.com/vn/vn/publications/legal-news-brief/250811-personal-data-protection-law.html)
- [Nghị định 356/2025/NĐ-CP](https://thuvienphapluat.vn/phap-luat-nha-dat/toan-van-nghi-dinh-3562025ndcp-huong-dan-luat-bao-ve-du-lieu-ca-nhan-13670.html)
