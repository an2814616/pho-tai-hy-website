# Sơ đồ trang (Sitemap) – Phở Tài Hy

> Song ngữ vi/en. Tiếng Việt là mặc định (không tiền tố), tiếng Anh dưới `/en`.
> Đường dẫn tiếng Việt có dấu gạch là **đề xuất P1** (ADR 0001) – route hiện tại (`/menu`, `/about`…) sẽ đổi ở G2.

## 1. Website công khai

| Trang | URL tiếng Việt | URL tiếng Anh | Nguồn dữ liệu | MVP |
| --- | --- | --- | --- | :---: |
| Trang chủ | `/` | `/en` | `SiteSetting`, `MenuItem` (isFeatured), `Branch`, `Promotion` đang chạy | Có |
| Thực đơn | `/thuc-don` | `/en/menu` | `MenuCategory` + `MenuItem` (isActive, sắp theo displayOrder) | Có |
| Chi tiết món | `/thuc-don/[slug]` | `/en/menu/[slug]` | `MenuItem` | Có |
| Giới thiệu | `/gioi-thieu` | `/en/about` | `SiteSetting` (câu chuyện thương hiệu vi/en) | Có |
| Tin tức & khuyến mãi | `/tin-tuc` | `/en/news` | `Post` (PUBLISHED), `Promotion` | Có |
| Chi tiết bài viết | `/tin-tuc/[slug]` | `/en/news/[slug]` | `Post` | Có |
| Liên hệ & chi nhánh | `/lien-he` | `/en/contact` | `Branch` (giờ mở cửa), `SpecialHours` (ngày lễ/Tết), `SiteSetting` (Zalo, mạng xã hội) | Có |
| Câu hỏi thường gặp | `/lien-he#hoi-dap` | `/en/contact#hoi-dap` | Một phần của trang Liên hệ; `/hoi-dap`, `/en/faq` cũ chuyển hướng 308 | – |
| Chính sách quyền riêng tư | `/chinh-sach-quyen-rieng-tu` | `/en/privacy-policy` | Nội dung tĩnh vi/en | Có |
| Giỏ hàng & gửi đơn | `/gio-hang` | `/en/cart` | Giỏ trong `localStorage` + `MenuItem` (giá đọc lại từ DB), `SiteSetting` (bật nhận đơn / giao hàng), `Branch` (giờ mở cửa) – `noindex` | Có (ADR 0002) |
| Xác nhận đơn | `/dat-hang/[code]` | `/en/order/[code]` | `Order` + `OrderItem` (không hiện SĐT/địa chỉ) – `noindex` | Có (ADR 0002) |
| Đặt bàn | `/dat-ban` | `/en/reservation` | `Reservation` | Sau MVP |

### Tệp kỹ thuật cho SEO

| URL | Nội dung |
| --- | --- |
| `/sitemap.xml` | Liệt kê mọi trang vi + en, kèm `alternates` hreflang |
| `/robots.txt` | Cho phép website, chặn `/admin` và `/api` |
| `/opengraph-image` | Ảnh chia sẻ mạng xã hội mặc định |
| JSON-LD trên `/` và `/lien-he` | schema.org `Restaurant` (địa chỉ, giờ mở cửa, SĐT, `hasMenu`) |
| JSON-LD trên `/thuc-don` | schema.org `Menu` → `MenuSection` → `MenuItem` (giá VND) |

### Thành phần dùng chung mọi trang (mobile-first)

- **Header:** logo, nút chuyển ngôn ngữ `VI | EN`, menu dạng ngăn kéo (☰) trên di động.
- **Thanh hành động cố định cạnh dưới (chỉ di động):** `Gọi` · `Zalo` · `Chỉ đường`.
- **Giỏ hàng** (khi nhận đơn đang bật): nút giỏ có số món ở header; trên di động hiện dải "Giỏ (n) · tạm tính" phía trên thanh hành động khi giỏ có món.
- **Footer:** địa chỉ, giờ mở cửa hôm nay, mạng xã hội, link chính sách quyền riêng tư.

## 2. CMS quản trị (chỉ tiếng Việt, không index)

| Trang | URL | Vai trò được vào | MVP |
| --- | --- | --- | :---: |
| Đăng nhập | `/admin/login` | Mọi người (không có đăng ký) | Có |
| Tổng quan | `/admin` | ADMIN, EDITOR | Có |
| Thực đơn – danh mục & món | `/admin/menu` | ADMIN, EDITOR | Có |
| Bài viết & khuyến mãi | `/admin/content` | ADMIN, EDITOR | Có |
| Thư viện ảnh | `/admin/media` | ADMIN, EDITOR | Có |
| Chi nhánh & giờ mở cửa | `/admin/settings/branch` | ADMIN | Có |
| Cấu hình website & SEO | `/admin/settings` | ADMIN | Có |
| Người dùng | `/admin/users` | ADMIN | Có |
| Nhật ký hoạt động | `/admin/audit` | ADMIN | Có |
| Đơn hàng | `/admin/orders`, `/admin/orders/[id]` | ADMIN, EDITOR | Có (ADR 0002) |
| Hộp thư đặt bàn | `/admin/reservations` | ADMIN, EDITOR | Sau MVP |

Giao diện CMS chỉ tiếng Việt; **nội dung** nhập trong CMS có 2 ô vi/en cạnh nhau (xem `WIREFRAMES.md`).

## 3. Sơ đồ điều hướng

```text
Website (vi: /        en: /en)
├── Thực đơn ─────────── Chi tiết món
├── Giỏ hàng ─────────── Xác nhận đơn (/dat-hang/[code])
├── Tin tức & khuyến mãi ─ Chi tiết bài viết
├── Giới thiệu
├── Liên hệ & chi nhánh
├── Hỏi đáp
└── Chính sách quyền riêng tư

CMS (/admin – cần đăng nhập)
├── Tổng quan
├── Đơn hàng ── Chi tiết đơn
├── Thực đơn ── Danh mục / Món
├── Bài viết & khuyến mãi
├── Thư viện ảnh
├── Cấu hình ── Chi nhánh & giờ mở cửa / Website & SEO   (ADMIN)
├── Người dùng                                          (ADMIN)
└── Nhật ký hoạt động                                   (ADMIN)
```
