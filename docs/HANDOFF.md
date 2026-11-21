# Bàn giao dự án – Website & CMS Phở Tài Hy

> Cập nhật: 17/11/2026 (bước 29: rà go-live + vá maplibre-gl và lấy IP) · Tài liệu này dành cho người hoặc AI agent nhận làm tiếp.
> Đọc theo thứ tự: mục 1 (quy tắc) → 3 (tiến độ) → 4 (kiến trúc) → 7 (việc tiếp theo).
> Giao diện / design token / từng khối trang chủ: **`docs/design/FRONTEND.md`**.
>
> ⚠️ **DB local đang chứa dữ liệu THẬT của quán** (địa chỉ, SĐT/Zalo, link bản đồ, ảnh trang chủ, Facebook, năm thành lập – anh An nhập qua CMS). **Không chạy `npm run db:seed`** khi chưa cần – seed ghi đè chi nhánh, giờ mở cửa và món mẫu (xem mục 5).

---

## 1. Quy tắc bắt buộc (từ `CLAUDE.md`, người duyệt: anh Tài)

1. **Trước mỗi việc: trình bày kế hoạch + danh sách file sẽ sửa, CHỜ anh Tài đồng ý rồi mới làm.**
2. Không cài thêm thư viện, không đổi kiến trúc, không mở rộng phạm vi khi chưa hỏi.
3. Mỗi lần một việc nhỏ; chạy `npm run lint` và `npm run build` trước khi báo xong.
4. **Không đọc, in ra hay sửa file `.env`.** Không đưa bí mật vào code.
5. Migration chỉ chạy trên database **local**. Không kết nối staging/production.
6. **Không tự `git push`** (bị chặn trong `.claude/settings.json`; anh Tài tự push). Commit message tiếng Anh: `feat: ...`, `fix: ...`, `chore: ...`, `docs: ...`.
7. Trả lời và viết tài liệu bằng tiếng Việt; code, tên biến, commit bằng tiếng Anh.
8. Đối chiếu kế hoạch với thứ tự cổng G0–G6 trong file `Lộ trình triển khai Website & CMS Phở Tài Hy.md` trước khi làm.

`.claude/settings.json` chặn: đọc `.env*`, `git push`, `npx prisma migrate reset`. Hỏi lại khi: `npm install`, `git commit`.

### Công nghệ đã chốt (không tự ý đổi)

| Thành phần | Phiên bản / ghi chú |
|---|---|
| Node | 24 LTS (`engines.node >=24`). Máy hiện tại đang chạy Node 26 – xem mục 5 |
| Next.js | 16.4.x, App Router, thư mục `src/`, `cacheComponents: true`, `partialPrefetching: true` |
| React | 19.3 |
| TypeScript | strict |
| Tailwind CSS | 4 (`@tailwindcss/postcss`, `postcss.config.mjs`) |
| ESLint | 9 flat config, `eslint-config-next` (core-web-vitals + typescript) |
| PostgreSQL | 17 (Docker) |
| Prisma | **7** (`prisma`, `@prisma/client`, `@prisma/adapter-pg` ^7). **Không dùng Prisma 8.** Docs: https://www.prisma.io/docs/orm/v7 |
| Xác thực | Better Auth 1.7.21 (đã tích hợp ở bước 3). Không dùng Auth.js/NextAuth |
| Validation | Zod 4 cho mọi dữ liệu vào từ form/API |

> ⚠️ `AGENTS.md`: Next 16 khác nhiều so với kiến thức cũ. Đọc tài liệu trong `node_modules/next/dist/docs/` trước khi viết code Next.

---

## 2. Phạm vi sản phẩm (G1 đã chốt – `docs/architecture/decisions/0001-g1-scope.md`)

- **D1** 1 chi nhánh (bảng `Branch` vẫn giữ để mở rộng).
- **D2** Một bảng giá chung; giá lưu `Int` VNĐ.
- **D3** Song ngữ vi/en: tiếng Việt không tiền tố (`/thuc-don`), tiếng Anh dưới `/en` (`/en/menu`). Trường nội dung có cặp `xxxVi` / `xxxEn?`; thiếu bản en thì hiện bản vi.
- **D4** Đặt bàn để **sau MVP**. ~~MVP không thu thập dữ liệu cá nhân khách~~ → **sửa bởi ADR 0002 (14/11/2026)**: MVP có **đặt hàng online** (giỏ hàng → đơn về CMS `/admin/orders`, trả khi nhận, mang về + giao tận nơi, không cổng thanh toán). Thu tên/SĐT/địa chỉ tối thiểu, ô đồng ý, xoá sau 90 ngày. Nhận đơn **mặc định tắt**; trước khi bật cần rà pháp lý (BVDLCN + thủ tục TMĐT với Bộ Công Thương).
- **D5** Ưu tiên di động (thanh Gọi · Zalo · Chỉ đường cố định dưới màn hình).
- **D6** Nhập thực đơn tay trong CMS (không đồng bộ POS).
- Đề xuất đã áp dụng: **P1** URL tiếng Việt. Còn chờ: **P2** ảnh lưu ổ đĩa VPS, **P3** nội dung bài viết dạng JSON/đoạn văn, **P4** bảng `Promotion` riêng.
- Câu hỏi còn mở với chủ quán: Q1 ai cập nhật nội dung; Q2 tên miền/logo/ảnh; Q3 đồng bộ POS; Q4 ngân sách & ra mắt trước Tết (~6/2/2027).

Tài liệu G1: `docs/requirements/{PROJECT_REQUIREMENTS,SITEMAP,CONTENT_CHECKLIST}.md`, `docs/design/WIREFRAMES.md`, `docs/architecture/DATA_MODEL.md`. **SITEMAP.md là nguồn chuẩn cho URL và danh sách trang.**

---

## 3. Tiến độ hiện tại

### 3.1 Theo cổng lộ trình

| Cổng | Trạng thái |
|---|---|
| G0 – Môi trường | Phần code xong (PR #1–#5). Anh Tài còn tự làm: cài Node 24 LTS, `npm uninstall -g node`, chuyển repo vào Organization, bật 2FA/secret scanning, cài MCP Context7 + Playwright |
| G1 – Phạm vi & thiết kế | Xong (PR #6). Câu hỏi Q1–Q4 chưa có trả lời |
| G2 – Nền tảng dữ liệu & public | **Đang làm**: schema lõi + seed + layout song ngữ + thực đơn + chi tiết món + footer/menu di động + đăng nhập CMS + **CMS Thực đơn** + **Nhật ký thay đổi** + **Thư viện ảnh** + **Cấu hình chi nhánh & giờ mở cửa** + **Liên hệ** + **Nội dung website / Giới thiệu / landing page** + **Tin tức & khuyến mãi** xong |
| G3 – CMS chủ quán dùng được | Chưa bắt đầu |
| G4 – Hoàn thiện nội dung, SEO | Chưa bắt đầu |
| G5 – Triển khai (VPS, tên miền, sao lưu, khôi phục thử) | Chưa bắt đầu – cần ngân sách & quyết định chủ quán |
| G6 – Ra mắt & vận hành | Chưa bắt đầu |

### 3.2 Git

| Nhánh | Commit | Trạng thái |
|---|---|---|
| `main` | `b5a52a2` | Đồng bộ với `origin/main` (PR #1–#6 đã merge) |
| `feat/seed-sample-menu` | `69eaff7` feat: add sample menu seed data | **Chưa push** |
| `feat/public-layout-menu` (tách từ nhánh seed, đã chứa `69eaff7`) | `ce063f9` public layout · `50da48f` menu pages · `8ee6faf` HANDOFF · `7f605e4` menu item detail pages · `1660197` footer + mobile nav · `8ffbbe6` HANDOFF · `8f0a073` auth · `55394f3` CMS danh mục · `460506d` CMS món · `a3eaffe` nhật ký · `f10fde6` thư viện ảnh · `54516a6` giờ mở cửa · `3664864` Liên hệ · `0ed507c` SiteSetting · `d178685` giao diện & landing · (+ commit bài viết) | **Chưa push, nhánh đang đứng** |

Repo GitHub `an2814616/pho-tai-hy-website` đang **Private**. Anh Tài muốn làm xong hết rồi mới push (lo hạn mức GitHub miễn phí). Lưu ý: push không tốn tiền; chỉ GitHub Actions tính phút. Từ khi chuyển Private, mọi lượt CI đều kẹt `queued` (nghi do billing). **CI giờ chỉ chạy tay** (`workflow_dispatch`, anh Tài duyệt 13/11/2026): push / PR không kích hoạt CI; chạy ở GitHub → Actions → CI → Run workflow. Các nhánh cũ đã merge trên remote chưa xoá.

### 3.3 Đã làm xong (đã kiểm tra lint + build + chạy thử)

- **Khung**: Next 16, ESLint 9, Tailwind 4, CI GitHub Actions (`npm ci → lint → build`, Node 24, `DATABASE_URL` giả; **chỉ chạy tay**).
- **Prisma 7**: `prisma.config.ts` (`defineConfig, env` từ `prisma/config`), generator `prisma-client` → `src/generated/prisma` (gitignore, sinh lại bằng `postinstall`). Migration `20261111185352_init_core_schema`.
- **Model**: `User` (enum `Role` ADMIN/EDITOR, mặc định EDITOR), `Session`, `Account`, `Verification` (lõi Better Auth), `Branch`, `MenuCategory`, `MenuItem`. Bảng đặt tên snake_case số nhiều.
- **Seed** `prisma/seed.ts` (`npm run db:seed`): chỉ chạy với DB local (từ chối `NODE_ENV=production` hoặc host không phải local), upsert nên chạy lại được – **nhưng ghi đè chi nhánh / giờ / món đã sửa trong CMS** (xem mục 5). Dữ liệu mẫu đã được anh Tài duyệt:
  - Danh mục **Phở** (`pho`): Phở Tái 45.000 ★, Phở Tái Gầu / Nạm / Gân / Viên / Bắp 55.000 (giá Phở Tái Viên là **giả định**).
  - Danh mục **Súp tủy** (`sup-tuy`): Súp Tủy Tái Trứng Hàu 80.000 ★, Súp Tủy Trứng 40.000.
  - Chi nhánh `main-branch`: địa chỉ "Đang cập nhật", SĐT `0900000000`, giờ 06:00 – 22:00 cả tuần (bảng `opening_hours`) (**dữ liệu tạm**).
- **Layout song ngữ**: 3 root layout `(vi)`, `(en)`, `(admin)` + `global-not-found.tsx` (404 chung). Header (logo, link Thực đơn, nút VI | EN), thanh hành động di động (Gọi `tel:` · Zalo `zalo.me` · Chỉ đường Google Maps) đọc từ `Branch`.
- **Trang thực đơn** `/thuc-don` + `/en/menu`: đọc DB lúc có request, tab danh mục dính đầu trang, giá định dạng vi/en, nhãn ★ Nổi bật, nhãn Hết món, khung ảnh tạm 4:3, 1 cột di động / 2 cột desktop, `alternates.languages` (hreflang). Cả thẻ món là link sang trang chi tiết.
- **Ẩn/hiện món**: cột `MenuItem.isActive` (migration `20261112080351_add_menu_item_is_active`). Món ẩn không hiện ở thực đơn, trang chi tiết trả 404 (đã thử).
- **Trang chi tiết món** `/thuc-don/[slug]` + `/en/menu/[slug]`: danh mục (link về `#slug` của thực đơn), tên, giá, nhãn, mô tả, nút quay lại, `generateMetadata` với hreflang. Slug sai / món ẩn → `notFound()` → `(vi)/not-found.tsx` / `(en)/not-found.tsx`.
- **Footer** (`SiteFooter`): địa chỉ (link chỉ đường), SĐT, giờ mở cửa theo ngôn ngữ, điều hướng, ©. **Menu ☰ di động** (`MobileNav`, client): đóng bằng Esc / bấm nền / chọn link; desktop hiện link ngay trên header. Menu ☰ mới kiểm tra qua HTML, **chưa bấm thử trên trình duyệt thật**.

- **Đăng nhập CMS (Better Auth)**: email/mật khẩu (≥ 12 ký tự), **tắt tự đăng ký**, vai trò ADMIN/EDITOR (`role` không nhận từ client), phiên 7 ngày, giới hạn đăng nhập 5 lần/phút (bật cả dev), tắt telemetry. Proxy (`src/proxy.ts`) chỉ chặn sớm khi thiếu cookie; lớp bảo vệ thật là `requireUser()` / `requireRole()` (`src/server/auth/session.ts`). Khung CMS (`(workspace)/layout.tsx`) hiện tên + vai trò, nút Đăng xuất, menu lọc theo vai trò; `/admin/settings`, `/admin/users` chỉ ADMIN. Đã thử: chưa đăng nhập → 307 về login; cookie giả → DAL chặn; sai mật khẩu → 401; quá 5 lần → 429; POST sign-up → bị từ chối; EDITOR vào `/admin/users` → về `/admin`; đăng xuất → phiên `null`.
- **Tạo tài khoản / đặt lại mật khẩu**: `npm run admin:create -- --email ... --name "..." --role ADMIN` và `npm run admin:create -- --email ... --reset-password` (mật khẩu nhập ẩn, chỉ DB local, đặt lại thì đăng xuất mọi phiên). DB local có 1 tài khoản thật (ADMIN, do anh Tài tạo) – **giữ nguyên**, không xoá khi dọn dữ liệu thử (tài khoản thử dùng đuôi `@photaihy.test`).

- **CMS Thực đơn** (`/admin/menu`): danh mục + món nhóm theo danh mục; nút bật/tắt nhanh *Hiện/Ẩn*, *Còn/Hết món*, *★ Nổi bật* (giá trị mới được bind sẵn nên bấm lặp không đảo ngược); ▲▼ sắp xếp (displayOrder cách 10, chạy trong transaction); thêm/sửa danh mục và món (ô vi/en cạnh nhau, giá nhận `45000`/`45.000`, giới hạn 1.000–10.000.000đ, slug tự tạo từ tên tiếng Việt, **cảnh báo khi đổi slug đã lưu**, đổi danh mục → món xuống cuối danh mục mới). Quyền: **ADMIN + EDITOR thêm/sửa/ẩn/sắp xếp; chỉ ADMIN xoá**; danh mục còn món không xoá được. Form lỗi giữ lại dữ liệu đã nhập. Đã thử tự động 45 trường hợp (gửi form như trình duyệt không JS): 4a 18/18, 4b 27/27. **Chưa bấm thử trên trình duyệt thật.**

- **Nhật ký thay đổi** (`AuditLog`, migration `20261112094212_add_audit_log`): mọi action CMS ghi nhật ký **trong cùng transaction** (`recordAudit(actor, entry, tx)`); UPDATE chỉ lưu trường đổi `{field: {from, to}}` + câu tóm tắt tiếng Việt ("Sửa món Phở Tái: giá: 45.000đ → 50.000đ"); lưu không đổi gì / bấm lặp → không ghi; DELETE lưu bản ghi cũ; đăng nhập ghi qua `databaseHooks.session.create.after` (lỗi ghi không chặn đăng nhập). Không lưu IP/thiết bị. Lưu `userEmail`/`userName` để vẫn đọc được khi tài khoản bị xoá (`userId` → SetNull). Trang `/admin/audit` (chỉ ADMIN): mới nhất trước, 50 dòng/trang, lọc theo người / loại, giờ Asia/Ho_Chi_Minh, xem JSON chi tiết. Đã thử 17/17 + chạy lại 4a/4b (18/18, 27/27). **Chưa có**: tự xoá nhật ký cũ (sẽ cần chính sách lưu giữ).

- **Thư viện ảnh** (`MediaAsset`, migration `20261112095815_add_media_assets`; `MenuItem.imageUrl` → `imageId`, SetNull): `/admin/media` tải 1 ảnh/lần ≤ 10MB (JPEG/PNG/WebP/AVIF; **HEIC chưa hỗ trợ** – báo lỗi hướng dẫn), kiểm tra định dạng bằng nội dung file (sharp), ảnh tối thiểu 200px, chặn ảnh > 50 triệu pixel; tự xoay theo EXIF; xuất WebP q80 các cỡ 400/800/1600 (không phóng to ảnh nhỏ); **xoá EXIF/GPS** (đã kiểm tra). File lưu ở `storage/media/<32 hex>/<w>.webp` (gitignore; đổi bằng env `MEDIA_STORAGE_DIR`), phục vụ qua route `/media/[key]/[file]` (chỉ nhận đúng mẫu tên → chống path traversal; `Cache-Control: immutable`). Sửa chú thích vi/en; xoá: chỉ ADMIN, chỉ khi không món nào dùng, xoá cả file. Có nhật ký. Form món có lưới chọn ảnh; trang công khai dùng `<img srcset sizes>` (`MenuImage`), trang chi tiết ưu tiên tải ảnh. `next.config.ts`: `serverActions.bodySizeLimit` và `proxyClientMaxBodySize` = `11mb`. Đã thử 37/37 + chạy lại các bước trước (62/62).

- **Chi nhánh & giờ mở cửa (bước 7a)** (migration `20261112101948_branch_structured_hours`): `Branch.openingHoursVi/En` → `hoursNoteVi/En` (ghi chú, có thể trống), thêm `zaloPhone` (trống → dùng `phone`); bảng `OpeningHours` (7 dòng/chi nhánh, `dayOfWeek` 0 = CN, phút trong ngày; **giờ đóng ≤ giờ mở = qua nửa đêm**) và `SpecialHours` (ngày lễ/đổi giờ, `@db.Date`, ghi đè giờ tuần). `src/lib/hours.ts`: mọi tính toán theo **Asia/Ho_Chi_Minh** (`shopNow`, `hoursOn`, `isOpenAt` có xét khung qua nửa đêm của hôm qua, `todayStatus`). CMS `/admin/settings/branch` (**chỉ ADMIN**): tên, địa chỉ, SĐT, Zalo (Zod: số VN `^(\+84|0)\d{9,10}$`, cho phép dấu cách), link Google Maps (chỉ `https:`), giờ 7 ngày (`<input type="time">` + ô Nghỉ), ghi chú vi/en; thêm/xoá ngày đặc biệt (từ hôm nay đến 1 năm tới, chặn trùng ngày). Nhật ký `entityType: "Branch"`. Footer hiện "Hôm nay: 06:00 – 22:00 · Đang mở cửa/Đã đóng cửa" + ghi chú; nút Zalo dùng `zaloPhone`. Đã thử 42/42 + chạy lại 4a/4b/5/6 (99/99).

- **Trang Liên hệ (bước 7b)** `/lien-he` + `/en/contact` (`ContactView` trong Suspense): địa chỉ, SĐT, nút Gọi · Nhắn Zalo · Chỉ đường (**không nhúng bản đồ**), nhãn Đang mở/Đã đóng cửa theo giờ VN, dòng "Hôm nay" (có ghi chú ngày đặc biệt), bảng giờ tuần Thứ hai → Chủ nhật với hôm nay tô đậm (`aria-current="date"`), ghi chú giờ, danh sách ngày nghỉ/đổi giờ sắp tới; hreflang vi ↔ en. Menu chính thêm mục Liên hệ; route cũ `/contact` đã xoá (404); nút trên trang chủ trỏ `/lien-he`. Đã thử 24/24 + chạy lại 7a 42/42.

- **Nội dung website (bước 8a)** (`SiteSetting` 1 dòng `id = "site"`, migration `20261112105454_add_site_settings`): tiêu đề/đoạn mở đầu/ảnh trang chủ, tiêu đề + nội dung câu chuyện (văn bản thuần, cách đoạn bằng dòng trống) + ảnh, năm thành lập (tuỳ chọn, 1900–năm nay), Facebook/Instagram/TikTok (chỉ `https` + đúng tên miền), mô tả SEO vi/en (≤ 160). CMS `/admin/settings/site` (**chỉ ADMIN**), ô chọn ảnh dùng lại `ImagePicker` (prop `name`). Ảnh đang dùng trên website **không xoá được** (thư viện hiện "dùng trên website"). Nhật ký `entityType: "SiteSetting"`. Seed tạo nội dung mẫu **chỉ khi chưa có** (không ghi đè nội dung chủ quán đã sửa) – **dữ liệu tạm, chủ quán cần duyệt câu chữ**.
- **Giao diện công khai + landing page (bước 8b)**: font `Be Vietnam Pro` (chữ) + `Newsreader` (tiêu đề serif) qua `next/font/google` (tự host lúc build – **build cần mạng** để tải font lần đầu), khai báo ở `src/app/fonts.ts`. Bảng màu token Tailwind trong `globals.css`: `paper`, `paper-deep`, `ink`, `ink-soft`, `line`, `brand` (#8e1f16), `brand-dark`, `brass`; class `font-display`. Nguyên tắc: góc vuông nhẹ (`rounded-sm`), đường kẻ mảnh, không gradient/emoji/số liệu tiếp thị viết cứng, icon SVG nét mảnh tự vẽ (`components/public/icons.tsx`). Header mới (chữ ký serif, nút "Xem thực đơn"), menu ☰ icon SVG, footer nền mực (mạng xã hội, giờ hôm nay), thanh dưới di động icon SVG. **Trang chủ** `/` + `/en` (`components/public/home/HomeView.tsx`): mở đầu (tiêu đề, đoạn dẫn, nút Thực đơn/Chỉ đường, giờ hôm nay + địa chỉ; ảnh trang chủ hoặc thẻ đỏ "giờ mở cửa hôm nay" khi chưa có ảnh) · Món nên thử (món ★; ≥ 3 món đều có ảnh → lưới ảnh, không thì kiểu thực đơn in có đường chấm) · Câu chuyện · Ghé quán (nền mực, bảng giờ tuần, ngày nghỉ sắp tới). **Trang Giới thiệu** `/gioi-thieu` + `/en/about`. Trang Thực đơn: danh mục chưa có ảnh nào → kiểu thực đơn in thay vì khung "Chưa có ảnh". `PageHeader` dùng chung cho trang con. Route cũ `/about` đã xoá. Đã kiểm tra bằng ảnh chụp Chrome headless (desktop 1440 + di động 500px) và test 25/25.
  - **Làm lại trang chủ "Đậm chất quán" (13/11/2026, anh Tài chọn hướng này)**: hero **ảnh tràn viền** + lớp mực phẳng `bg-ink/60` (chưa có ảnh → nền đỏ + hoạ tiết tô phở), **dải đỏ biển hiệu `TodayBand`** (giờ hôm nay + trạng thái · địa chỉ · nút SĐT/Zalo trên desktop), nền **giấy sần** (`.paper-grain`, chỉ website công khai – gắn trên `<body>` của `PublicShell`), hoạ tiết nét mảnh tự vẽ (`BowlMotif`, `StarAniseMotif`, `HerbMotif`, `Ornament` trong `icons.tsx`), "Món nên thử" kiểu thực đơn in trong khung viền đôi, nhịp nền kem → kem đậm → mực. Bỏ `TodayCard`. Chi tiết: `docs/design/FRONTEND.md`. Đã chụp kiểm tra desktop + di động; test 8b/9/12b qua.
  - **Chỉnh cho điện thoại (14/11/2026)**: header tự ẩn khi cuộn xuống / hiện khi cuộn lên (`ScrollHeader`, chỉ < md; tab danh mục thực đơn trượt theo nhờ class `below-header`); hero di động có dòng trạng thái "Đang mở · đến 22:00" / "Đã đóng · mở lại 06:00 sáng mai" (`nextChange` + `describeNextChange` trong `src/lib/hours.ts`, thử 11/11 trường hợp gồm qua nửa đêm, ngày đặc biệt, nghỉ cả tuần); khói tô phở bay nhẹ (`steam-rise`, tắt khi giảm chuyển động); footer di động gọn hơn. Đã chụp `/`, `/en`, `/thuc-don` ở 1440px và 500px. **Chưa vuốt thử header trên điện thoại thật.**

- **Tin tức & khuyến mãi (bước 9)** (migration `20261112113426_add_posts`; một model `Post` có `type` NEWS/PROMOTION – tài liệu cũ tách `Promotion`, đã gộp, xem `DATA_MODEL.md`): nội dung **văn bản thuần** (cách đoạn bằng dòng trống, hiển thị bằng `<p>` nên không thể chèn HTML/script). CMS `/admin/content` (ADMIN + EDITOR; lọc Tất cả/Tin tức/Khuyến mãi; nhãn Nháp/Hẹn giờ/Đã đăng/KM đã kết thúc), `/admin/content/new` (`?type=PROMOTION`), `/admin/content/[id]`. Hai nút: **Đăng** (ngày giờ đăng trống = ngay; tương lai = hẹn giờ, giờ VN qua `datetime-local`) và **Lưu nháp / Gỡ xuống**. Khuyến mãi bắt buộc ngày kết thúc (ngày bắt đầu tuỳ chọn). Ảnh bìa từ thư viện (ảnh đang làm ảnh bìa không xoá được). Xoá chỉ ADMIN. Nhật ký `entityType: "Post"`. Công khai: `/tin-tuc` + `/en/news` (khuyến mãi còn hạn – đang/sắp diễn ra – ở trên, tin mới bên dưới, tối đa 30 tin, **chưa phân trang**), `/tin-tuc/[slug]` + `/en/news/[slug]` (khuyến mãi hết hạn vẫn mở được qua link cũ nhưng hiện "đã kết thúc"). Trang chủ có khối "Tin tức & khuyến mãi" (khuyến mãi đang chạy trước, tối đa 3 thẻ). Menu thêm "Tin tức"; route cũ `/articles` đã xoá. Đã thử 38/38.
- **Quản lý người dùng (bước 11a)** (migration `20261112120118_add_user_disabled_at`: `User.disabledAt`): `/admin/users` (**chỉ ADMIN**) thêm tài khoản (tên, email – tự chuyển chữ thường, vai trò), sửa tên/vai trò, khoá/mở khoá, đặt lại mật khẩu. Mật khẩu khi tạo / đặt lại (16/11/2026): ADMIN chọn **tự đặt** (mặc định – nhập 2 lần, ≥ `MIN_PASSWORD_LENGTH` ký tự, `manualPasswordSchema`; lỗi thì ô mật khẩu để trống, không trả lại qua `values`; thông báo nhắc người dùng tự đổi lại) hoặc **sinh ngẫu nhiên** (`src/server/users/password.ts`, 16 ký tự chia nhóm 4, chỉ hiện **một lần** qua `FormState.secret`, nút Chép). Component chung `PasswordChoice`; "Đặt lại mật khẩu" trong danh sách là khối thu gọn. Không lưu dạng rõ, không ghi nhật ký; chưa có cờ "bắt đổi mật khẩu lần đầu". **Không có xoá tài khoản** (khoá khi nhân viên nghỉ để giữ lịch sử). Chốt an toàn: không tự đổi vai trò / tự khoá / tự đặt lại mật khẩu của mình; luôn còn ≥ 1 ADMIN đang hoạt động (transaction `Serializable`, xung đột P2034 → báo thử lại). Khoá, đổi vai trò, đặt lại mật khẩu → xoá mọi phiên của người đó. Tài khoản bị khoá bị chặn ở 2 lớp: `databaseHooks.session.create.before` (đăng nhập trả 403 – chỉ sau khi mật khẩu đúng nên không lộ email; form báo "Tài khoản đã bị khoá") và `getCurrentUser`. Danh sách hiện lần đăng nhập gần nhất (từ nhật ký SIGN_IN) và số phiên còn hạn. `/admin/account` (mọi vai trò, link ở tên trên header): tự đổi mật khẩu qua `auth.api.changePassword` (`revokeOtherSessions`), sai mật khẩu hiện tại 5 lần → chặn 15 phút (đếm trong bộ nhớ tiến trình – `src/server/users/attempts.ts`; đủ cho 1 máy chủ). Nhật ký `entityType: "User"`. Đã thử 55/55. Hạn chế đã biết: gửi form đổi mật khẩu **không có JS** thì trang trả về chỉ hiện khung chờ (phiên cũ vừa bị thay) dù đổi thành công; API `/api/auth/update-user` của Better Auth cho người đã đăng nhập tự đổi tên mà không ghi nhật ký (vai trò thì không đổi được – xem lại ở bước 13).
- **Trang Tổng quan (bước 11b)** `/admin` (`src/server/dal/dashboard.ts`): lời chào + ngày; lối tắt (Viết tin, Thêm món, Tải ảnh; ADMIN thêm Giờ mở cửa); số món đang bán / hết món / ẩn; bản nháp, bài hẹn giờ, khuyến mãi hết hạn trong 7 ngày; trạng thái mở cửa + giờ hôm nay + ngày đặc biệt 30 ngày tới. Riêng ADMIN: **việc cần làm trước khi ra mắt** (địa chỉ/SĐT còn giá trị seed `Đang cập nhật` / `0900000000`, chưa có link Google Maps, chưa có ảnh trang chủ, món đang hiện chưa có ảnh – tự ẩn khi xong) và 8 hoạt động gần nhất (không tính đăng nhập). Đã thử 21/21.
- **Hỏi đáp & Chính sách quyền riêng tư (bước 12a)**: `/hoi-dap` + `/en/faq` (`components/public/FaqView.tsx`, `<details>` chạy không cần JS, câu đầu mở sẵn) – **chỉ gồm câu trả lời lấy từ dữ liệu thật** (giờ tuần + ghi chú, ngày nghỉ sắp tới, địa chỉ + chỉ đường, SĐT/Zalo trong CMS) hoặc từ cách website hoạt động (chưa đặt bàn online, giá ở trang Thực đơn, nhãn "Hết món", bản tiếng Anh). **Chờ chủ quán trả lời** (CONTENT_CHECKLIST N3) rồi mới thêm: chỗ đỗ xe, hình thức thanh toán, mang về, giao hàng, món chay / dị ứng, có nhận giữ chỗ qua điện thoại không. `/chinh-sach-quyen-rieng-tu` + `/en/privacy-policy` (`PrivacyView.tsx`, ngày cập nhật `PRIVACY_UPDATED`): mô tả đúng hiện trạng – không tài khoản khách, không form, không cookie theo dõi/thống kê (chỉ cookie đăng nhập CMS), nhật ký máy chủ, liên kết ngoài (không nhúng bản đồ / font / nút MXH), quyền theo Luật BVDLCN 2025, liên hệ lấy từ CMS. **Bản nháp – cần người có chuyên môn pháp lý rà lại (N4)**; thêm thống kê, đặt bàn hay form thì **phải sửa trang này**; ghi cụ thể thời gian lưu nhật ký máy chủ khi chốt VPS (G5). Footer thêm "Hỏi đáp" và link chính sách. Route cũ `/faq` đã xoá. Đã thử 22/22.
- **SEO (bước 12b)**: `src/lib/site-url.ts` – địa chỉ gốc lấy từ **`NEXT_PUBLIC_APP_URL`** (mặc định `http://localhost:3000`; **phải đặt tên miền thật khi triển khai**, nếu không sitemap / JSON-LD / ảnh chia sẻ trỏ về localhost), dùng làm `metadataBase` ở 2 layout công khai (kèm `openGraph` site_name, locale vi_VN/en_US). `/robots.txt` (chặn `/admin`, `/api`). `/sitemap.xml` (`src/app/sitemap.ts` + `dal/seo.ts`, đọc DB lúc request): 7 trang tĩnh + món đang hiện + bài đã đăng, mỗi URL có bản vi/en kèm hreflang. Ảnh chia sẻ 1200×630 tĩnh (`server/seo/og-image.tsx`, `opengraph-image.tsx` trong `(vi)` và `(en)/en`; URL có hậu tố băm do route group). JSON-LD (`server/seo/jsonld.ts`, `components/public/StructuredData.tsx`, trong Suspense): `Restaurant` trên trang chủ + Liên hệ (giờ tuần gộp theo khung giờ, ngày đặc biệt sắp tới dạng `validFrom/validThrough`, ảnh trang chủ, mạng xã hội; **bỏ địa chỉ / SĐT khi còn giá trị seed** – `src/lib/placeholders.ts`), `Menu` → `MenuSection` → `MenuItem` (giá VND) trên Thực đơn; JSON thoát `<` để nội dung CMS không chèn được script. Chưa khai báo `acceptsReservations` / `priceRange` (chờ chủ quán xác nhận). Đã thử 20/20.
- **Rà bảo mật (bước 13b)**: (1) 23/23 Server Action gọi `requireUser`/`requireRole` ở dòng đầu; DAL CMS cũng kiểm tra. (2) Better Auth `disabledPaths`: qua HTTP chỉ còn `/sign-in/email`, `/sign-out`, `/get-session` (+ `/ok`, `/error`); tắt `/update-user` (tự đổi tên không qua nhật ký), `/change-password` (để mọi lần đổi đi qua trang Tài khoản có giới hạn nhập sai), `/change-email`, `/delete-user`, đặt lại mật khẩu qua email, social, quản lý phiên… Gọi phía server `auth.api.*` không bị ảnh hưởng. **Thêm tính năng dùng API nào của Better Auth từ trình duyệt thì phải bỏ đường dẫn đó khỏi danh sách.** (3) `next.config.ts`: `X-Frame-Options: DENY`, CSP `frame-ancestors 'none'; base-uri 'self'; form-action 'self'; object-src 'none'` (chưa giới hạn script vì Next dùng script nội tuyến), `nosniff`, `Referrer-Policy`, `Permissions-Policy`, tắt `X-Powered-By`; HSTS chỉ khi `NODE_ENV=production`. (4) `npm audit`: thư viện chạy thật 0 lỗi; 7 cảnh báo mức trung bình chỉ ở công cụ lint (`typescript-eslint` → `minimatch`), đã thử `npm audit fix` (12/11/2026, được duyệt): **không có bản sửa** – `@typescript-eslint/typescript-estree` 8.72.2 (mới nhất) chỉ nhận `minimatch` 10.x, cảnh báo áp cho 7.0.0–11.0.0 (GHSA-g3hv-75wg-m249). Không ép bằng `overrides` (nhảy phiên bản lớn, dễ hỏng lint). **Xem lại khi `typescript-eslint` ra bản mới** rồi chạy lại `npm audit fix`. (5) Không có file bí mật trong git; HTML thô chỉ ở JSON-LD (đã thoát `<`). Đã thử 17/17 + chạy lại bài thử người dùng 55/55. **Còn lại cho G5**: phiên hết hạn chưa được dọn định kỳ (bảng `session` lớn dần – thêm job dọn khi lên VPS); giới hạn đăng nhập và đếm sai mật khẩu lưu trong bộ nhớ (chạy 1 tiến trình); đặt `BETTER_AUTH_URL`/`NEXT_PUBLIC_APP_URL` là `https://` tên miền thật để cookie có cờ Secure.
- ⚠️ **Soft 404**: với `cacheComponents` (PPR), trang chi tiết món / bài không tồn tại hiện nội dung "Không tìm thấy trang" + `noindex` nhưng **mã HTTP vẫn 200** (khung trang đã gửi trước khi biết không có dữ liệu; đã thử gọi `notFound()` trong `generateMetadata`, kể cả với user-agent Googlebot vẫn 200). Google tôn trọng `noindex` nên chấp nhận được; xem lại ở bước SEO (12). **Bước 12 đã xem lại**: giữ nguyên – sitemap chỉ liệt kê URL có thật nên Google không gặp các trang này qua sitemap.

### 3.4 Còn là trang trống / file rỗng

- Bước 13 đã xoá các file rỗng (`src/modules/*`, `src/server/security`, `src/types`, `src/lib/index.ts`, `src/server/dal/index.ts`) và 2 tài liệu rỗng (`MODULE_DESIGN.md`, `REQUIREMENT_TRACEABILITY.md` – cấu trúc code xem mục 4). Thư mục `tests/{unit,integration,e2e}` vẫn trống: **chưa có test runner** (đã bỏ script jest); các bài thử CMS hiện chạy bằng script ngoài repo, chưa đưa vào CI.
- `src/app/api/health/route.ts` trả JSON đơn giản.

---

## 4. Kiến trúc & quy ước code (đã áp dụng – giữ nguyên)

```
src/
├── app/
│   ├── (vi)/layout.tsx        root layout <html lang="vi"> → PublicShell
│   ├── (vi)/page.tsx, thuc-don/page.tsx, thuc-don/[slug]/page.tsx, not-found.tsx, ...
│   ├── (en)/layout.tsx        root layout <html lang="en">
│   ├── (en)/en/page.tsx, en/menu/page.tsx, en/menu/[slug]/page.tsx, not-found.tsx
│   ├── (admin)/layout.tsx     root layout CMS (noindex)
│   ├── (admin)/admin/...
│   ├── global-not-found.tsx   404 chung (experimental.globalNotFound)
│   └── api/health/route.ts
├── components/public/         PublicShell, SiteHeader, MobileNav (client), LanguageSwitcher (client),
│                              SiteFooter, MobileActionBar, MenuView (+ MenuItemBadges), MenuItemDetail,
│                              NotFoundContent
├── lib/i18n.ts                Lang, ui (chuỗi vi/en), pick, formatPrice, homePath, menuPath, menuItemPath,
│                              mainNavItems, counterpartPath
├── lib/branch-links.ts        phoneDigits, zaloUrl, directionsUrl (dùng chung header bar + footer)
├── server/auth/index.ts       Cấu hình Better Auth (`auth`), MIN_PASSWORD_LENGTH
├── server/auth/session.ts     getCurrentUser (React cache), requireUser, requireRole – DAL xác thực
├── lib/auth-client.ts         createAuthClient (better-auth/react) cho form đăng nhập / đăng xuất
├── components/admin/          LoginForm (Zod), SignOutButton
├── components/admin/          + FormFields, SlugField, DeleteForm (xác nhận), MoveButtons, menu/{CategoryForm,MenuItemForm,FlagToggle}
├── lib/slug.ts, lib/form-state.ts   slugify tiếng Việt; FormState cho useActionState
├── server/menu/               schemas.ts (Zod danh mục/món, đọc FormData), ordering.ts (moveInOrder)
├── server/dal/admin-menu.ts   Đọc thực đơn cho CMS (cả mục đang ẩn), mỗi hàm gọi requireUser()
├── app/(admin)/admin/(workspace)/menu/actions.ts   Server Actions thực đơn
├── server/audit/              log.ts (recordAudit), describe.ts (diffFields, describeChanges tiếng Việt)
├── server/dal/audit.ts        getAuditLogs / getAuditActors (requireRole ADMIN), parseAuditFilter (Zod, giá trị sai → bỏ qua)
├── lib/media.ts               mediaUrl, mediaSrcSet, mediaDefaultSrc, kiểu MediaImage (dùng chung server/client)
├── lib/media-upload.ts        (trình duyệt) gom file từ ô chọn / kéo-thả thư mục, lọc file không phải ảnh, thu nhỏ cạnh dài 2400px (canvas) khi > 2400px hoặc > 9MB; HEIC gửi nguyên
├── server/media/              process.ts (sharp: prepareImage = kiểm tra + HEIC→JPEG bằng heic-convert, makeVariants = xoay + WebP 3 cỡ, MediaError), storage.ts (đọc/ghi/xoá file, mediaRoot)
├── server/dal/admin-media.ts  getAdminMedia, getMediaOptions (requireUser)
├── app/media/[key]/[file]/route.ts   Phục vụ ảnh
├── components/admin/media/    BulkUploader (nhiều ảnh / cả thư mục, tiến độ từng ảnh, thử lại; gọi uploadMediaItem từng ảnh), AltForm · components/admin/menu/ImagePicker · components/public/MenuImage
├── proxy.ts                   Chặn sớm /admin/* khi không có cookie phiên (Next 16: proxy thay middleware)
├── server/db/index.ts         Prisma client singleton (PrismaPg adapter, throw nếu thiếu DATABASE_URL)
├── server/dal/                Data Access Layer: branch.ts (getMainBranch),
│                              menu.ts (getPublicMenu, getPublicMenuItem – bọc React `cache`)
└── generated/prisma/          (sinh tự động, không commit)
```

Quy ước:

- **Đọc DB ở trang công khai** (đổi ở bước 28): cấu hình quán, đặt hàng, chi nhánh, thực đơn dùng `"use cache"` + `cachePublicContent()` (`src/server/public-cache.ts`) → nằm sẵn trong khung tĩnh. **`npm run build` cần DB đang chạy.** Server Action CMS ghi các dữ liệu này phải gọi `refreshPublicContent()` **sau** transaction. Bài viết, đơn hàng, sitemap vẫn `await io()` (phụ thuộc giờ / dữ liệu riêng). Component tính theo giờ thật ("đang mở", năm ở chân trang…) gọi `await connection()` (từ `next/server`) ở đầu và nằm trong `<Suspense>`.
- Chỉ `select` đúng cột cần dùng; trả kiểu `Public...` khai báo rõ trong DAL.
- Chuỗi giao diện cố định thêm vào `ui.vi` và `ui.en` trong `src/lib/i18n.ts` (cả hai cùng key). Nội dung từ DB dùng `pick(vi, en, lang)`.
- Thêm cặp URL vi ↔ en mới vào `ROUTE_PAIRS` (i18n.ts) để nút chuyển ngôn ngữ chạy đúng; trang con dùng chung slug (`/thuc-don/pho-tai` ↔ `/en/menu/pho-tai`).
- Mỗi trang public khai báo `metadata` có `alternates.languages`.
- Layout dùng kiểu toàn cục `LayoutProps<"/">` (Next 16 typed routes).
- **Route động `[slug]`**: trang truyền nguyên `params` (Promise) vào component con nằm trong `<Suspense>`; con `await params` rồi gọi DAL. Hàm DAL dùng cho cả `generateMetadata` và trang thì bọc `cache` của React.
- **Client hook đọc URL** (`usePathname`…) chỉ có lúc request trên route động → component dùng hook phải nằm trong `<Suspense>` có fallback (xem `LanguageSwitcher` / `LanguageSwitcherFallback`), nếu không build lỗi `CLIENT_HOOK_DYNAMIC`.
- Thêm trang mới vào điều hướng: sửa `mainNavItems()` trong `i18n.ts` (header, menu ☰, footer dùng chung).
- **Mọi trang / Server Action trong CMS phải gọi `requireUser()` hoặc `requireRole()`** (không dựa vào proxy). Đọc phiên lúc request → nằm trong `<Suspense>` (layout workspace đã bọc sẵn cho các trang con).
- **Server Action CMS**: `requireUser()/requireRole()` → Zod (`safeParse`, trả `fieldErrors` + `values`) → Prisma; lỗi trùng slug bắt mã `P2002`; xong thì `redirect()` (form) hoặc `refresh()` từ `next/cache` (bật/tắt, sắp xếp). Form client dùng `useActionState` và `key` theo `state.values` để giữ dữ liệu khi lỗi.
- **Thao tác CMS mới (bài viết, ảnh, chi nhánh…) phải gọi `recordAudit()` trong cùng `db.$transaction(async (tx) => …)`**; thêm `entityType` mới vào `AuditEntry` và `ENTITY_TYPES` (dal/audit.ts), nhãn trường vào `LABELS` (audit/describe.ts).
- **Trang CMS đọc DB** đặt `export const instant = false` (layout workspace cũng vậy) – nếu không, dev báo "uncached data during prerendering or a navigation".
- Mobile-first: body có `pb` chừa chỗ cho thanh hành động; header `sticky top-0 h-14`, phần dính bên dưới dùng `top-14`.
- Màu: **website công khai** dùng token `paper` / `paper-deep` / `ink` / `ink-soft` / `line` / `brand` / `brand-dark` / `brass` (`globals.css`, xem `docs/design/FRONTEND.md`) – không thêm mã hex rải rác. **CMS** vẫn dùng `stone-*` + `red-700` (cố ý tách khỏi giao diện công khai).

---

## 5. Môi trường & cạm bẫy đã gặp

| Vấn đề | Cách xử lý |
|---|---|
| Máy Windows có shim `node` hỏng ở `AppData\Roaming\npm\node` (gói `node` cài global) | Trong Git Bash: `export PATH="/c/Program Files/nodejs:$PATH"` trước mọi lệnh npm/npx. Node thực tế là v26.13.0 (chưa phải 24) |
| Dịch vụ Windows `postgresql-x64-16` chiếm cổng 5432 | Docker PG17 (`photaihy_postgres`) map ra **5433**; `.env` và `.env.example` dùng 5433 |
| Build cần DB thật đang chạy (từ bước 28: dữ liệu công khai có cache được đọc lúc build) | `docker compose up -d` rồi `npm run build` (dùng `DATABASE_URL` trong `.env`). DB giả `dummy` **không còn dùng được** |
| npm 11 chặn install script của dependency (prisma engines, esbuild) | Schema engine vẫn có sẵn và chạy được; không cần xử lý thêm |
| Đổi tên cả thư mục bị "Permission denied" (editor đang khoá) | Dùng `git mv` từng file |
| Kiểm tra DB bằng script | `npx tsx --env-file=.env --tsconfig tsconfig.json <script.ts>` import `src/server/db/index.ts` (không in nội dung `.env`) |
| Chạy thử | `npx next dev -p 3123` rồi `curl`; nhớ tắt server sau khi xong (máy ít RAM) |
| `next dev` tự chèn block vào `AGENTS.md` | Bình thường, có thể commit kèm |
| Prisma 7: `migrate dev` **không tự chạy `generate`** → build lỗi kiểu "field không tồn tại" | Sau mỗi migration chạy `npx prisma generate` |
| Script tsx dùng `await` cấp ngoài cùng | Đặt đuôi `.mts`; import file tuyệt đối trên Windows phải dạng `file:///E:/photaihy/...` |
| Biến môi trường xác thực | `.env` cần `BETTER_AUTH_SECRET` (≥ 32 ký tự ngẫu nhiên) và `BETTER_AUTH_URL` (dev: `http://localhost:3000`). Agent không được đọc `.env`; `.env.example` chưa được thêm 2 biến này (chờ anh Tài) |
| Thử API đăng nhập bằng curl | Gửi kèm header `Origin: http://localhost:3000` và chạy dev ở cổng khớp `BETTER_AUTH_URL` |
| Thêm trang mới có `PageProps<"/...">` mà tsc báo route không hợp lệ | Chạy `npx next typegen` (hoặc build/dev) để sinh lại kiểu route |
| Thử Server Action không cần trình duyệt | Đọc `<form>` trong HTML (các ô ẩn `$ACTION_*`) rồi POST multipart kèm cookie + `Origin`; script mẫu từng dùng: scratchpad `formtest.py` (không commit). Đăng nhập test nhiều lần sẽ dính giới hạn 5 lần/phút |
| Ảnh tải lên lưu ngoài `public/` | Next production không phục vụ file thêm vào `public/` sau build → dùng route `/media/...`. **G5: thư mục `storage/media` (hoặc `MEDIA_STORAGE_DIR`) phải nằm trong bản sao lưu** và không nằm trong thư mục bị xoá khi deploy |
| Truy cập file với đường dẫn động | Turbopack cảnh báo "tracing of the whole project" → thêm `/*turbopackIgnore: true*/` (xem `storage.ts`) |
| `<img>` thay vì `next/image` | Ảnh đã nén sẵn 3 cỡ; dùng `<img srcset>` kèm `eslint-disable-next-line @next/next/no-img-element` có lý do |
| **`npm run db:seed` ghi đè dữ liệu thật**: upsert với `update: data` cho `Branch` (địa chỉ, SĐT → "Đang cập nhật" / `0900000000`), `OpeningHours`, `MenuCategory`, `MenuItem` (chỉ `SiteSetting` là `update: {}`). 13/11/2026 bộ test ngoài repo chạy seed + xoá `SiteSetting` → mất thông tin quán; đã khôi phục bằng cách áp lại giá trị `to` trong `AuditLog` của tài khoản thật | Không chạy seed trên DB đã có dữ liệu thật. Nếu lỡ chạy: đọc `audit_logs` (UPDATE `Branch` / `SiteSetting` của người dùng thật) và áp lại theo thứ tự thời gian. Đề xuất (chưa duyệt): seed chỉ tạo khi chưa có bản ghi |
| Dev server để chạy qua đêm / sau khi máy ngủ → mọi route động (`/media/...`, `[slug]`) trả 500, log `.next/dev/logs/next-development.log` có "Jest worker encountered 2 child process exceptions", `write EPIPE` | Tắt tiến trình cũ rồi `npm run dev` lại (dữ liệu và code không lỗi) |
| Slug sai trên trang `[slug]` trả HTTP **200** (nội dung 404 + `noindex`) | Do `notFound()` nằm trong Suspense sau khi khung trang đã gửi. Chấp nhận ở MVP; muốn 404 thật phải đổi cách render (hỏi trước) |

Lệnh thường dùng: `docker compose up -d` · `npx prisma migrate dev --name <ten>` (local) · `npm run db:seed` · `npx prisma studio` · `npm run lint` · `npm run build`.

---

## 6. Mô hình dữ liệu – việc còn thiếu (xem `docs/architecture/DATA_MODEL.md`)

- ~~`MenuItem` thiếu `isActive`~~ → đã thêm (bước 1).
- ~~`MenuItem.imageUrl` → `imageId`~~ → đã làm (bước 6).
- ~~`SpecialHours`, giờ mở cửa có cấu trúc~~ → đã làm (bước 7a).
- ~~`SiteSetting`~~ → đã làm (bước 8a).
- ~~`Post`, `Promotion`~~ → gộp thành `Post` (bước 9). (`AuditLog` đã có – bước 5.) `Reservation` để sau MVP. `Order` / `OrderItem` thêm theo ADR 0002 (bước 14b).

---

## 7. Việc cần làm để hoàn chỉnh MVP (đề xuất – **chưa được anh Tài duyệt**)

Mỗi bước = 1 commit local, có lint + build + chạy thử. Trình kế hoạch từng bước theo quy tắc 1 (trừ khi anh Tài cho phép làm liền mạch).

| # | Việc | Phụ thuộc / quyết định |
|---|---|---|
| 1 | ✅ Trang chi tiết món + `MenuItem.isActive` (`7f605e4`) | Xong |
| 2 | ✅ Footer + menu ☰ di động (`1660197`) | Xong (link chính sách chờ bước 12) |
| 3 | ✅ Đăng nhập CMS bằng Better Auth (vai trò, tắt đăng ký, script tạo tài khoản, proxy + DAL) | Xong. Chưa có: quên mật khẩu qua email, 2FA |
| 4 | ✅ CMS Thực đơn (`55394f3` danh mục, + commit món) | Xong. Ảnh món chờ bước 6, nhật ký chờ bước 5 |
| 5 | ✅ Nhật ký thay đổi + `/admin/audit` | Xong |
| 6 | ✅ Thư viện ảnh + ảnh món (`sharp` 0.35 đã được duyệt và cài) | Xong. **14/11/2026:** tải nhiều ảnh / cả thư mục (chọn ảnh, chọn thư mục trên máy tính, kéo-thả), thu nhỏ trên trình duyệt (ảnh > 10MB vẫn vào được), HEIC (`heic-convert` ^2 đã được duyệt và cài), giữ thư mục trong tên ảnh, bỏ qua ảnh trùng tên + kích thước, đếm ảnh chưa có chú thích. Chú thích điền từng ảnh sau khi tải. Server Action chạy lần lượt nên tải ~2–5 giây/ảnh (HEIC ~4 giây) |
| 7 | ✅ CMS Chi nhánh + giờ mở cửa + `SpecialHours` (`54516a6`); trang `/lien-he` + `/en/contact` | Xong. Chỉ nút Chỉ đường, không nhúng bản đồ |
| 8 | ✅ `SiteSetting` + `/gioi-thieu` + `/en/about` (`0ed507c`) + **giao diện mới & landing page** (làm sớm phần lớn bước 10) | Xong. Chưa có: logo ảnh (đang dùng chữ ký serif), ảnh OpenGraph |
| 9 | ✅ Bài viết & khuyến mãi (nháp/đăng/hẹn giờ, ảnh bìa); `/tin-tuc`, `/tin-tuc/[slug]` + bản en; khối tin trên trang chủ | Xong – anh Tài chọn (a) ô văn bản thuần. Chưa có: phân trang, tìm kiếm bài |
| 10 | ✅ Trang chủ đầy đủ (làm ở bước 8 + khối tin ở bước 9) | Xong |
| 11 | ✅ Quản lý người dùng (thêm, đổi vai trò, khoá, đặt lại mật khẩu) + Tài khoản của tôi + trang Tổng quan | Xong. Chưa có: quên mật khẩu qua email, 2FA, xoá phiên hết hạn định kỳ |
| 12 | ✅ `/hoi-dap`, `/chinh-sach-quyen-rieng-tu` (+ en); `sitemap.xml`, `robots.txt`, JSON-LD `Restaurant` + `Menu`, ảnh chia sẻ | Xong. Chờ: câu trả lời FAQ của chủ quán, rà pháp lý chính sách, `NEXT_PUBLIC_APP_URL` thật |
| 13 | ✅ Dọn file rỗng (`e2b3d46`), rà bảo mật + header (`85a517a`), kiểm tra giao diện điện thoại | Xong. Chụp ở bề rộng 500px (Chrome headless không nhỏ hơn được) – **cần thử trên điện thoại thật 360–390px**; CMS chưa chụp được ở chế độ đăng nhập |

| 14 | Đặt hàng online (ADR 0002) – **14a** ADR + tài liệu ✅; **14b** schema `Order`/`OrderItem` (+ `nameEn` ảnh chụp tên tiếng Anh) + công tắc `orderingEnabled`/`deliveryEnabled`/`deliveryNoteVi/En` trong `SiteSetting` – migration `20261114054102_add_orders` ✅; **14c** giỏ hàng + nút thêm món ✅ (`components/public/cart/`: `cart-store.ts` dùng `useSyncExternalStore` + `localStorage` khoá `pth-cart-v1`, 1–20/món, ≤ 30 dòng, đồng bộ giữa tab; `AddToCartButton` trên thực đơn + chi tiết món; nút giỏ header từ md + dải "Xem giỏ" di động; chỉ hiện khi `getOrderingSettings().orderingEnabled` và món còn. Đã thử Playwright 21/21); **14d** trang giỏ + gửi đơn + trang xác nhận ✅ (`/gio-hang`, `/en/cart`, `/dat-hang/[code]`, `/en/order/[code]` – noindex; `server/orders/`: Zod `checkoutSchema(lang)` thông báo theo ngôn ngữ, `createOrder` kiểm tra công tắc + quán đang mở + giờ nhận trong `pickupSlots` (`lib/order-slots.ts`, ≥ 30 phút, bước 15 phút) + **giá từ DB** (lệch giá / món hết → trả `updatedItems`/`removedSlugs`, client cập nhật giỏ), `guard.ts` 5 đơn/IP/10 phút + token chống gửi trùng (bộ nhớ, 1 tiến trình), ô bẫy `website`; trang xác nhận không chọn tên/SĐT/địa chỉ/ghi chú. Đã thử: server 31/31, trình duyệt 390px 22/24 – 2 "lỗi" là mã đơn sai trả HTTP 200 + trang "Không tìm thấy" (giống `/thuc-don/[slug]` – `notFound()` trong Suspense khi streaming); **G5: cấu hình reverse proxy ghi đúng `x-forwarded-for`**); **14e** CMS `/admin/orders` ✅ (tab Đang xử lý / Hoàn tất / Đã huỷ / Tất cả, đơn cũ nhất trước; `AutoRefresh` 15 giây khi tab đang hiện; số đơn Mới trên menu CMS; trang `/admin/orders/[id]` có gọi / Zalo khách; `setOrderStatus` chỉ theo `ORDER_TRANSITIONS` (Mới → Xác nhận/Huỷ, Xác nhận → Hoàn tất/Huỷ), kèm trạng thái đang thấy nên bấm lặp / 2 người cùng bấm không lỗi; Huỷ hỏi lại; ADMIN + EDITOR; nhật ký `entityType: "Order"` chỉ ghi mã + trạng thái; mở trang Đơn hàng → `anonymizeExpiredOrders` xoá tên/SĐT/địa chỉ/ghi chú đơn > 90 ngày + 1 dòng nhật ký – **G5: thêm job định kỳ**. Đã thử Playwright 27/27 (tài khoản thử tạo bằng `admin:create` rồi xoá; server thử phải đặt `BETTER_AUTH_URL` đúng cổng)); **14f** cấu hình bật/tắt nhận đơn & giao hàng ✅ (mục riêng `/admin/settings/ordering` thay vì gộp vào form Nội dung website – chỉ ADMIN; 2 công tắc + ghi chú giao hàng vi/en ≤ 500 ký tự; hộp nhắc việc cần kiểm tra trước khi bật; nhật ký "Sửa đặt hàng online: …"; link "Đổi" trên trang Đơn hàng trỏ tới đây. Đã thử Playwright 17/17); **14g** chính sách quyền riêng tư + Hỏi đáp ✅ (`PrivacyView`: mục "Khi anh chị đặt món trên website" – dữ liệu thu, mục đích, ai xem, xoá sau 90 ngày, không thanh toán online, IP dùng tạm 10 phút chống spam, cách yêu cầu huỷ/sửa/xoá; mục "Cookie và bộ nhớ trình duyệt" nói về giỏ hàng; viết đúng cả khi bật/tắt nhận đơn; `PRIVACY_UPDATED` = 2026-11-14. `FaqView`: câu "Có đặt món mang về / giao tận nơi?" trả lời theo công tắc thật) | Code xong (14a–14g). **Nhận đơn đang TẮT** – xem danh sách "Trước khi bật nhận đơn" bên dưới |
| 15 | **Phí giao theo bản đồ + tổng tiền chốt (ADR 0003, 14/11/2026)** – **15a** schema + tính tiền + Goong + báo giá ký số + `createOrder` so tổng ✅ (migration `20261114090914_delivery_fee_by_distance`; `lib/order-pricing.ts` dùng chung web/máy chủ – km làm tròn lên 0,1, phí lên 1.000đ; `server/maps/goong.ts` DistanceMatrix `vehicle=bike` / AutoComplete / Place Detail / Geocode, khoá `GOONG_API_KEY` chỉ ở máy chủ; `server/orders/quote.ts` HMAC (khoá suy từ `BETTER_AUTH_SECRET`), hạn 60 phút, gắn toạ độ quán; `delivery-actions.ts` chỉ chạy khi đang nhận giao, 60 lần/10 phút/IP, ngoài vùng theo đường chim bay thì không gọi Goong; tổng khác số khách thấy → không tạo đơn, trả bảng giá mới); **15b** trang đặt món ✅ (`DeliveryPicker` – tìm địa chỉ, vị trí hiện tại, chạm/kéo ghim, điểm đã lưu trên máy `pth-delivery-v1`; `DeliveryMap` MapLibre + nền Goong tải động khi chọn giao, `cooperativeGestures`; bảng tiền + nút "Đặt món · tổng"; trang xác nhận hiện phí + tổng; `Permissions-Policy: geolocation=(self)`); **15c** CMS ✅ (toạ độ quán ở Thông tin quán; `/admin/settings/ordering` thêm đơn giá/km, bán kính, phí tối thiểu, miễn phí từ, phụ phí + bảng "sẵn sàng giao hàng"; nút bật/tắt phụ phí trên trang Đơn hàng – ADMIN + EDITOR, có nhật ký; thẻ đơn hiện phí, tổng chốt, link chỉ đường tới điểm ghim; ẩn danh 90 ngày xoá cả toạ độ); **15d** chính sách + Hỏi đáp ✅ | Code xong. **Cần khoá Goong mới chạy giao hàng** – xem bên dưới |
| 16e | **Bổ sung đặt món (16/11/2026, anh Tài duyệt)** – **icon giỏ hàng** hiện cả trên header điện thoại (`HeaderCartLink`); **đơn gần đây + tra cứu mã đơn** ở trang Giỏ hàng (`RecentOrders`, chỉ lưu mã đơn + giờ đặt trong `localStorage` `pth-recent-orders-v1` của máy khách, tối đa 5 đơn / 7 ngày; ô nhập mã `TH-XXXXXX` – `lib/order-code.ts`; chính sách quyền riêng tư đã ghi rõ); **topping & tuỳ chọn món (ADR 0004)** – CMS `/admin/menu/options` (nhóm gắn theo danh mục, giá thêm ≥ 0, chọn tối đa, tạm hết; xoá chỉ ADMIN; nhật ký `MenuOptionGroup`), bảng chọn `OptionSheet` khi khách bấm "+", giỏ tách dòng theo bộ tuỳ chọn (`lineKey`), máy chủ kiểm tra + tính lại giá, đơn lưu ảnh chụp `OrderItem.options`, thẻ đơn CMS in topping đậm đỏ | Code xong |
| 16 | **Quy trình xử lý đơn (ADR 0003 §3, 14/11/2026)** – **16a** trạng thái ✅ (`CONFIRMED` đổi tên thành `PREPARING` "Đang nấu" – nhận đơn = bắt đầu nấu; thêm `DELIVERING` "Đang giao" chỉ cho đơn giao; luật `nextStatuses(status, fulfillment)` trong `server/orders/status.ts`; `statusChangedAt`; trang theo dõi đơn của khách tự tải lại 20 giây khi đơn chưa xong); **16b** lý do huỷ ✅ (`CancelForm` – bắt buộc chọn: hết món / quá tải / ngoài vùng / khách huỷ / không gọi được / khác + ghi chú nội bộ ≤ 200 ký tự, "Khác" bắt buộc ghi chú; khách thấy câu lịch sự theo lý do, không thấy ghi chú; nhật ký chỉ ghi mã lý do); **16c** tự huỷ ✅ (`SiteSetting.autoCancelMinutes` mặc định **10**, 0 = tắt, sửa ở `/admin/settings/ordering`; `server/orders/expire.ts` chạy khi mở trang Đơn hàng / menu CMS / trang theo dõi đơn – **G5: job định kỳ**; nhật ký người thực hiện "Hệ thống (tự động)"; khách thấy "quán sẽ nhận đơn trong vòng N phút (trước HH:MM)"); **16d** chuông ✅ (`NewOrderBell` trên mọi trang CMS: hỏi máy chủ 15 giây/lần khi tab đang hiện, "ting" bằng Web Audio khi có đơn mới hơn, tiêu đề tab "(n) …", dải "Có n đơn mới" ngoài trang Đơn hàng; bấm "Bật chuông" 1 lần trên mỗi máy – lưu `localStorage` `pth-order-bell`). Đã thử: máy chủ 22/22, Playwright 390px 38/38, migration chạy được trên DB trống | Code xong |
| 17 | **Làm đẹp giao diện CMS (14/11/2026)** – chỉ giao diện, không đổi dữ liệu / quyền. **17a** màu thương hiệu (`body.cms` đổi bảng `stone-*`/`red-*` sang kem – nâu mực – đỏ sơn mài; `h1` serif; focus đỏ); **17b** header + điều hướng (icon SVG tự vẽ `admin/icons.tsx`, tab desktop có số đơn Mới, **thanh tab dưới đáy trên điện thoại** + menu "Thêm", nút chuông gọn); **17c** nút / ô nhập cao ≥ 44px, Thực đơn dạng hàng trên di động, Cài đặt dạng ô có icon; **17d** thẻ đơn (vạch màu trạng thái, nút gọi, nút trạng thái rộng), tab lọc có số đơn; **17e** Tổng quan thêm thẻ "Đơn online" (chờ nhận / đang làm / hoàn tất & doanh thu online hôm nay), trang đăng nhập dải đỏ + chữ ký serif. Quy ước: `docs/design/FRONTEND.md` §7. Đã thử: lint + build, 22 ảnh chụp trang CMS (390px + 1280px) không tràn ngang / không lỗi JS, Playwright quy trình đơn 38/38, menu "Thêm" (EDITOR / ADMIN) 18/18 | Code xong |
| 18 | **Làm đẹp web khách – phần đặt món (14/11/2026)** – chỉ giao diện, không đổi dữ liệu / cách tính tiền / luồng đặt đơn. **18a** trang theo dõi đơn (`OrderProgress` thanh tiến trình theo trạng thái + loại nhận, lời nhắn theo trạng thái, nút "Chép mã", thẻ "Chi tiết đơn", nút Gọi/Zalo lớn) – Playwright 30/30; **18b** giỏ hàng (món 2 hàng trên điện thoại, nút Bỏ có icon, "n phần", giỏ trống có hình) – 22/22; **18c** form đặt món (3 phần đánh số, thẻ Mang về / Giao có icon, ô cao 48px, tự cuộn + focus ô lỗi đầu tiên; `DeliveryPicker` không đổi) – 19/19 kèm đặt thử 1 đơn; **18d** thực đơn (món = 1 hàng + nút "+" tròn bên phải, desktop thẻ xếp liền `columns-2`) – 16/16; **18e** món có ảnh trên điện thoại = ảnh nhỏ vuông bên trái (máy tính giữ ảnh to) – 11/11; trang điện thoại 390px ngắn 10.098 → 6.266px (62%), hồi quy giỏ hàng bước 3: 17/17. **Chưa thử thật phần giao hàng** (máy local chưa bật giao/Goong) | Code xong |
| 19 | **Làm đẹp các trang khách còn lại, ưu tiên điện thoại (15/11/2026)** – chỉ giao diện. **19a** chi tiết món (món chưa có ảnh = khung thấp có hoạ tiết, giá + nút Thêm cùng 1 hàng) + trang 404 chung và 404 trong trang (font/màu/hoạ tiết của quán, nút xếp dọc rộng hết màn hình) – Playwright 83/89, 6 lỗi đều là mã HTTP 200 của món không tồn tại (soft 404 do PPR, đã ghi trong `PostDetail.tsx`); **19b** Liên hệ (thẻ địa chỉ/SĐT/giờ hôm nay có icon, 3 nút Gọi/Zalo/Chỉ đường cùng 1 hàng, bảng giờ trong khung) – 61/61; **19c** Giới thiệu (câu mở đầu dạng trích dẫn, hoạ tiết, khối "Ghé quán" lấy địa chỉ + giờ từ CMS) + Hỏi đáp (khung "Còn thắc mắc?" có nút Gọi/Zalo) – 55/55; **19d** Tin tức trống (hoạ tiết + nút Facebook/TikTok từ CMS + Xem thực đơn), thẻ khuyến mãi, chi tiết bài (tiêu đề nhỏ hơn, nút cuối bài xếp dọc trên điện thoại) – 27/27 + 66/66 với 2 bài thử tạm (đã xoá). Trang chủ, Chính sách không đổi | Code xong |
| 21 | **Đơn mới không bị bỏ quên (15/11/2026)** – `NewOrderBell.tsx` + `newOrdersSnapshot` (trả thêm giờ đơn Mới cũ nhất + số phút tự huỷ). **21a** đơn Mới chờ ≥ 3 phút → dải báo chuyển đỏ "Đơn lâu nhất đã chờ n phút · tự huỷ sau m phút" (không hiện đếm ngược khi tắt tự huỷ), chuông nhắc lại mỗi 30 giây (nếu máy đã bật chuông). **21b** chuông hỏi máy chủ cả khi tab bị ẩn (trình duyệt có thể giãn nhịp), tab ẩn → thông báo hệ thống của trình duyệt khi có đơn mới / đơn chờ lâu; xin quyền khi bấm bật chuông. Đồng hồ phút dùng `useSyncExternalStore` (không lệch HTML máy chủ). Playwright 16/16. **Giới hạn**: Android Chrome không cho `new Notification` (cần service worker) và điện thoại khoá màn hình thì trình duyệt ngừng chạy → **vẫn cần người trực màn hình CMS trong giờ mở cửa**. Báo qua Telegram: chủ quán không dùng (gác lại); Web Push: gác lại (có thể cần thư viện) | Code xong |
| 22 | **CMS gọn trên điện thoại (15/11/2026)** – chỉ giao diện. **22a** Thực đơn: ô tìm món không cần dấu, nút "Sắp xếp" (mũi tên lên/xuống chỉ hiện khi bật), thu gọn từng danh mục, chip nhảy tới danh mục, nhãn Còn/Hết món lên đầu, nút ≥ 44px trên điện thoại (`MenuListTools.tsx`) – 53/53. **22b** `FormActions` (FormFields): thanh Lưu/Huỷ dính trên thanh menu dưới ở form món, bài viết, thông tin quán, nội dung website, cấu hình đặt hàng. **22c** Thư viện ảnh lưới 2 cột, sửa chú thích/xoá nằm trong "Sửa" (`<details>`), ô nhập 16px (không phóng to trên iPhone); 390px: 5.210 → 1.872px. **22d** Nhật ký: khung lọc thu gọn, sửa lỗi ô "Người thực hiện" tràn khung; Người dùng: danh sách trước, "Thêm tài khoản" thu gọn; nút ≥ 44px – 22b–d: 116/116 | Code xong |
| 23 | **Bảng "Sẵn sàng mở web" (15/11/2026)** – danh sách việc trước khi ra mắt trên Tổng quan (chỉ ADMIN) có thanh tiến độ, việc chưa xong lên trước, việc xong thu gọn. Thêm: món đang hiện thiếu tên tiếng Anh, ảnh thiếu chú thích, chưa có bài đăng, chưa có link Facebook/TikTok, **giao hàng đang bật mà thiếu khoá Goong** (chỉ kiểm tra có/không). Dữ liệu local lúc thử: 6/10 – còn 42 món chưa có ảnh, 12 món thiếu tên tiếng Anh, 0 bài, thiếu khoá Goong – 26/26 (chung bước 24) | Code xong |
| 24 | **Chuẩn bị G5 (15/11/2026)** – `/api/health` hỏi DB thật (200/503, không lộ chi tiết, không cache); `src/instrumentation.ts` ghi lỗi máy chủ dạng JSON (đường dẫn không query, digest, mã lỗi, dòng đầu thông báo – không header/cookie/body); `scripts/backup/backup.sh` + `restore.sh` + `docs/development/BACKUP.md`. **Diễn tập khôi phục trên Docker local: 16/16 bảng khớp, 27/27 ảnh khớp.** Còn chờ G5: chọn nơi lưu bản sao ngoài VPS, cron, công cụ báo sập | Code xong |
| 25 | **Tăng tốc tải trang – font (15/11/2026)** – `src/app/fonts.ts`: `preload: false` cho cả 2 font (trước đó trình duyệt tải trước 16 file, cả độ đậm 700 chỉ CMS dùng), Newsreader dùng bản variable. Đo bản build, 4G chậm, 390px, trung vị 3 lần: trang chủ FCP 1616→896ms, tải xong 3172→2423ms, font 281→186KB (tổng 530→431KB); `/thuc-don` FCP 1412→920ms. Ảnh chụp trước/sau giống hệt. Ghi chú: web chạy `npm run dev` chậm hơn nhiều (FCP tới 13s) – đo tốc độ phải dùng bản build | Xong |
| 26 | **Tự host font (15/11/2026)** – `next/font/local` với 8 file trong `src/assets/fonts` (Be Vietnam Pro 400/500/600/700, Newsreader 400/500/600 + nghiêng 400; kèm giấy phép OFL). Mỗi độ đậm 1 file gộp latin + tiếng Việt, bỏ latin-ext; tải lại bằng `node scripts/fonts/fetch-fonts.mjs`. Build không còn gọi Google. Đo (như bước 25): trang chủ font 12 file/186KB → 5 file/118KB, tổng 431→361KB, tải xong 2423→2278ms; `/thuc-don/pho-tai` font 301→119KB, tải xong 2796→1990ms. Chữ hiển thị như cũ (lệch < 1px ở chữ có dấu vì nay kerning áp dụng được giữa chữ latin và chữ có dấu). Ký tự ngoài latin + tiếng Việt (vd. ş, ő) sẽ hiện bằng font dự phòng | Xong |
| 27 | **Ảnh vừa đủ nét trên điện thoại 3x (15/11/2026)** – hằng `PHONE_FULL_WIDTH = "62vw"` (`src/lib/media.ts`) cho `sizes` của 6 ảnh rộng hết màn trên điện thoại (hero + ảnh câu chuyện trang chủ, chi tiết món, giới thiệu, thẻ + chi tiết bài). Trước: máy 3x chọn bản 1600 (hero 199KB). Nay chọn bản 800 (57KB, nét ~2x). Đo màn 3x, 4G chậm: trang chủ LCP 2908→1928ms, ảnh 221→82KB, tổng 540→401KB; máy 1x/2x không đổi. **Còn lại (chưa làm, cần anh Tài duyệt vì đổi kiến trúc)**: nội dung trang công khai đọc DB mỗi lượt (`io()`), nằm trong khối Suspense nên React lật trễ ~300–500ms sau khung trang; dùng `"use cache"` + `updateTag` trong action CMS sẽ đưa nội dung vào khung tĩnh | Xong |
| 28 | **Cache dữ liệu trang công khai (15/11/2026, anh Tài duyệt đổi kiến trúc)** – `src/server/public-cache.ts`: `getSiteSetting`, `getOrderingSettings`, `getMainBranch`, `getPublicMenu`, `getPublicMenuItem`, `getSignatureItems` dùng `"use cache"` (1 tag chung, tự làm mới mỗi giờ); 12 Server Action CMS gọi `refreshPublicContent()` sau transaction (site, ordering, branch ×3, menu ×7, alt ảnh, phụ phí). Bài viết/đơn/sitemap vẫn đọc lúc request; 7 component tính theo giờ thật gọi `connection()`. **Build cần DB đang chạy.** Đổi khoá Goong → build lại (hoặc chờ ≤ 1 giờ). Thử CMS → trang khách: 12/12 (hết món/còn món, đoạn giới thiệu, thêm/xoá ngày nghỉ – đều thấy ngay; "Đang mở" đúng giờ thật). A/B trang chủ (màn 3x, 4G chậm, 7 lượt xen kẽ): tiêu đề + thanh Gọi có trong trang 1437→323ms, LCP 2844→2648ms, FCP như cũ (máy đo đang nhiễu nên các trang khác chưa đo xong) | Xong |
| 29 | **Rà sẵn sàng go-live + vá lỗ hổng (17/11/2026, anh Tài duyệt)** – Kết luận rà: **chưa sẵn sàng mở web** – code MVP gần xong (lint, `tsc` sạch; mọi Server Action CMS có `requireUser`/`requireRole`) nhưng G3–G6 chưa qua; còn thiếu hạ tầng G5, nội dung (DB local: 43/50 món chưa ảnh, 13 món thiếu tên EN, 0 bài, chi nhánh chưa có toạ độ), rà pháp lý, và **nhận đơn đang BẬT ở local** dù chưa xong danh sách "Trước khi bật nhận đơn". **29a** `maplibre-gl` 5.24.1 → **6.18.0** (`48bc429`) vá GHSA-jrc7-96c5-q579 (critical, XSS trong `DOM.sanitize`); bản 6 bỏ `export default` → `DeliveryMap.tsx` dùng `import * as maplibregl`; `npm audit --omit=dev` = 0 lỗ hổng. **Chưa xem bản đồ hiển thị thật** (chưa có khoá Goong) – khi có khoá phải mở thử trên điện thoại. **29b** `src/server/request-ip.ts` (`ebacace`) lấy IP **cuối** của `x-forwarded-for` (do proxy của mình ghi) thay vì IP đầu (khách tự gửi được) → không giả IP để vượt giới hạn 5 đơn/10 phút và 60 lượt tra bản đồ/10 phút. Đã thử tách IP 6/6; chưa gửi đơn thử (tránh ghi vào DB thật). Better Auth (đăng nhập CMS) tự bỏ qua IP đầu – khi nhiều IP thì dùng chung 1 bộ đếm (an toàn, nhưng người dò mật khẩu có thể làm người khác tạm không đăng nhập được) | Xong (lint + tsc + build) |
| 30 | **Trang Thực đơn dạng cuốn sách + ảnh riêng (21/11/2026, anh Tài duyệt)** – **30a** `MenuBook.tsx`: mỗi danh mục một trang, lật bằng vuốt ngang / nút ‹ › / tab danh mục / phím ← →, hiệu ứng lật 3D (`.menu-book-*` trong globals.css; giảm chuyển động → mờ dần), giữ `#slug` bằng `replaceState` (`71d310d`). **30b** đầu trang có ảnh (`PhotoPageHeader.tsx` – dùng chung cho Thực đơn / Giới thiệu / Liên hệ / Tin tức, vi + en; Giới thiệu tách `AboutHeader` chỉ dùng dữ liệu có cache để ảnh không chờ phần thân) + nền "mặt bàn" tối `.menu-table` (màu `--color-table`), tab / thanh trang đổi màu tối (`79d0a09`). **30c** ảnh đầu trang chọn trong CMS (Nội dung website → "Ảnh đầu trang", 4 ô: Thực đơn / Giới thiệu / Liên hệ / Tin tức; ô trống = "Dùng ảnh trang chủ"): bảng `PageBanner` (khoá `page`, danh sách trong `src/lib/page-banners.ts` – thêm trang không cần migration), migration `20261121081244_add_menu_page_image` rồi `20261121082028_add_page_banners` (chuyển cột `menuImageId` sang bảng, chép dữ liệu trước khi xoá cột) – **khi deploy chạy `prisma migrate deploy`**; `getPageBannerImage(page)` có cache, trống → ảnh đầu tiên chuỗi ảnh trang chủ; thư viện ảnh chặn xoá ảnh đang dùng (`pageBanners`); nhật ký "ảnh đầu trang …". **30d** mọi trang công khai (cả trang chủ: dưới ảnh mở đầu + dải đỏ là mặt bàn – Món nên thử + Tin tức chung tờ giấy kem, Câu chuyện tờ giấy kem đậm `PaperSheet tone="deep"`, Ghé quán đặt thẳng trên bàn liền chân trang) dùng bố cục "tờ giấy trên mặt bàn" (`TablePage.tsx`: `TableSurface` nền `.menu-table` + `PaperSheet` tờ giấy kem `.paper-sheet`, chung bóng / mép giấy với cuốn thực đơn): trang có ảnh = `PhotoPageHeader` (mép dưới chuyển sang màu bàn) + tờ giấy; trang không ảnh (Giỏ hàng, Theo dõi đơn, Hỏi đáp, Chính sách – vi + en) = `PageHeader` chữ kem đặt thẳng trên bàn + tờ giấy. Nội dung trong tờ giấy vẫn trên nền kem nên component cũ giữ màu; `PageHeader` giờ chỉ dùng trên nền tối. Đã thử trang khách khi chưa chọn ảnh riêng (về ảnh trang chủ); **chưa thử chọn ảnh trong CMS – anh Tài tự thử** (không ghi DB thật) | Xong (lint + build) |

#### Trước khi bật nhận đơn (`/admin/settings/ordering`)

1. Chủ quán trả lời N3: có nhận mang về / giao không, **ai trực trang Đơn hàng** trong giờ mở cửa. (Phí giao đã chốt: 5.000đ/km theo bản đồ, tối đa 5 km – ADR 0003.)
1b. Giao hàng (ADR 0003): đăng ký Goong (https://account.goong.io) → dán `GOONG_API_KEY` (máy chủ) và `NEXT_PUBLIC_GOONG_MAPTILES_KEY` (bản đồ) vào `.env` → **build lại** → nhập toạ độ quán ở Thông tin quán → `/admin/settings/ordering` hiện "Giao hàng sẵn sàng" → thử 1 đơn giao thật, so quãng đường với Google Maps. Xem bảng giá Goong và theo dõi số lượt gọi tháng đầu.
2. Người có chuyên môn pháp lý rà lại trang Chính sách quyền riêng tư (N4) – đặc biệt mục đặt món, thời hạn 90 ngày, người giao hàng.
3. Kế toán / luật sư kiểm tra **thủ tục thông báo website thương mại điện tử với Bộ Công Thương** (website cho đặt hàng, dù trả khi nhận).
4. Giờ mở cửa + ngày nghỉ trong CMS đúng (web chỉ nhận đơn khi quán đang mở).
5. Thử một đơn thật trên điện thoại từ đầu đến cuối (đặt → CMS → nhận đơn / đang nấu → (đang giao) → hoàn tất).
5b. Máy trực đơn tại quán: mở `/admin/orders`, bấm **"Bật chuông đơn mới"** một lần, để tab mở trong giờ bán, bật loa. Không ai bấm "Nhận đơn" trong 10 phút → đơn tự huỷ (đổi số phút ở `/admin/settings/ordering`).
6. G5: job định kỳ xoá dữ liệu khách > 90 ngày (hiện chạy khi mở trang Đơn hàng), reverse proxy đặt đúng `x-forwarded-for`, bảng `orders` nằm trong bản sao lưu, giới hạn tần suất dùng chung nếu chạy nhiều tiến trình. **Next chỉ nhận kết nối qua proxy** (không mở cổng 3000 ra Internet – nếu không `x-forwarded-for` vẫn giả được, bước 29b); đặt `advanced.ipAddress.trustedProxies` cho Better Auth để mỗi người có bộ đếm đăng nhập riêng.


Sau đó: G3 (chủ quán tự dùng thử CMS), G5 (VPS, tên miền, SSL, sao lưu hằng ngày ra ngoài VPS, **khôi phục thử thành công trước khi mở web**), G6.

### Quyết định đang chờ anh Tài

1. Cho phép làm liền mạch nhiều bước hay duyệt từng bước?
2. Thêm `sharp` cho thư viện ảnh?
3. ~~Cách soạn bài viết~~ → (a) ô văn bản thuần (đã duyệt).
4. ~~Đổi CI sang chạy tay~~ → đã đổi sang `workflow_dispatch`.
5. Q1–Q4 với chủ quán; dữ liệu thật: địa chỉ, SĐT, Zalo, link Google Maps, giờ mở cửa, giá Phở Tái Viên, mô tả món, ảnh.

---

## 8. Cách kiểm tra nhanh trạng thái khi nhận việc

```bash
export PATH="/c/Program Files/nodejs:$PATH"
git status && git log --oneline -5          # phải ở feat/public-layout-menu, sạch
docker compose up -d                         # Postgres 17 cổng 5433
npx prisma migrate status                    # 1 migration, đã áp dụng
npm run lint
npm run build                                # cần DB đang chạy (bước 28)
npm run dev                                  # cổng 3000; mở /, /thuc-don, /en/menu → 8 món, 2 danh mục, 2 ★, địa chỉ thật ở dải đỏ
```
