# Mô hình dữ liệu – Phở Tài Hy

> Nguồn sự thật là `prisma/schema.prisma` (Prisma 7, PostgreSQL 17). Tài liệu này giải thích thiết kế
> và liệt kê các bảng **dự kiến** cho G2+. Bảng dự kiến chưa có trong schema; mỗi bảng thêm bằng một
> migration riêng khi làm tính năng tương ứng.

## 1. Quy ước chung

| Quy ước | Chi tiết |
| --- | --- |
| Khoá chính | `String` – `cuid()` cho bảng nghiệp vụ; bảng Better Auth do Better Auth tự sinh id |
| Tên bảng | snake_case số nhiều qua `@@map` (`menu_items`, `users`…) |
| Thời gian | Mọi bảng nghiệp vụ có `createdAt`, `updatedAt` |
| Tiền | `Int`, đơn vị **VNĐ**, không dùng số thập phân; Zod kiểm tra `int().nonnegative()` |
| Song ngữ | Cột cặp `xxxVi` (**bắt buộc**) / `xxxEn` (**tuỳ chọn**, `null` → web dùng bản vi) |
| Slug | Một slug tiếng Việt không dấu, `@unique`, dùng chung cho cả vi và en |
| Ẩn/hiện | `isActive Boolean @default(true)` – ẩn khỏi web nhưng không xoá |
| Thứ tự | `displayOrder Int @default(0)` – sắp tăng dần |
| Xoá | Ưu tiên ẩn (`isActive=false`); khoá ngoại tới danh mục dùng `Restrict` để tránh mất món |

### Vì sao chọn cột `Vi/En` thay vì bảng dịch riêng

Chỉ có **2 ngôn ngữ cố định** → cột cặp đơn giản hơn: truy vấn không cần join, Prisma có kiểu rõ ràng,
form CMS ánh xạ 1-1. Nếu sau này cần ≥ 3 ngôn ngữ mới cân nhắc chuyển sang bảng translation (ghi ADR mới).

## 2. Bảng hiện có (migration `init_core_schema`)

```mermaid
erDiagram
    User ||--o{ Session : has
    User ||--o{ Account : has
    MenuCategory ||--o{ MenuItem : contains

    User {
        string id PK
        string email UK
        string name
        Role role "ADMIN | EDITOR, mặc định EDITOR"
    }
    MenuCategory {
        string id PK
        string nameVi
        string nameEn "nullable"
        string slug UK
        int displayOrder
        bool isActive
    }
    MenuItem {
        string id PK
        string nameVi
        string nameEn "nullable"
        string slug UK
        text descriptionVi
        text descriptionEn "nullable"
        int price "VNĐ"
        string imageUrl "nullable"
        bool isAvailable "còn / hết món"
        bool isFeatured
        int displayOrder
        string categoryId FK
    }
    Branch {
        string id PK
        string name
        string address
        string phone
        string googleMapsUrl "nullable"
        string openingHoursVi
        string openingHoursEn "nullable"
        bool isActive
    }
```

| Bảng | Vai trò | Ghi chú |
| --- | --- | --- |
| `users` | Tài khoản CMS | `role` enum `Role`; không mở đăng ký – ADMIN tạo tài khoản |
| `sessions`, `accounts`, `verifications` | Better Auth | Theo core schema Better Auth 1.7; `accounts.password` chứa mật khẩu đã băm |
| `branches` | Thông tin quán | 1 dòng (D1); giữ bảng để mở rộng chi nhánh sau |
| `menu_categories` | Danh mục thực đơn | Phở, Món thêm, Đồ uống… |
| `menu_items` | Món ăn | Giá chung (D2) |

### ⚠️ Khoảng trống cần bổ sung ở G2 (migration nhỏ)

1. **`MenuItem.isActive`** – yêu cầu CMS có "ẩn/hiện" món, khác với "hết món" (`isAvailable`). Hiện chưa có cột này.
2. **`MenuItem.imageUrl` → `imageId`** (khoá ngoại tới `MediaAsset`) khi làm thư viện ảnh, để có nhiều kích cỡ và chú thích vi/en.

## 3. Bảng dự kiến (G2 – G4)

| Bảng | Trường chính | Làm ở | Ghi chú |
| --- | --- | --- | --- |
| `SpecialHours` | `branchId`, `date`, `isClosed`, `opensAt?`, `closesAt?`, `noteVi`, `noteEn?` | G2 | Ngày lễ/Tết; ghi đè giờ thường của `Branch` |
| `MediaAsset` | `storageKey`, `mimeType`, `width`, `height`, `sizeBytes`, `variants` (JSON: các kích cỡ WebP), `altVi`, `altEn?`, `uploadedById` | G2 | Nơi lưu file theo đề xuất P2 (ổ VPS) |
| `Post` | `type` (`NEWS` / `PROMOTION`), `titleVi`, `titleEn?`, `slug` UK, `excerptVi`, `excerptEn?`, `bodyVi`, `bodyEn?` (**văn bản thuần**), `coverImageId?`, `status` (`DRAFT` / `PUBLISHED`), `publishedAt?`, `promoStartsOn?`, `promoEndsOn?` (`@db.Date`), `authorId?` | G2 ✅ | Gộp Bài viết + Khuyến mãi (bước 9, anh Tài duyệt cách soạn (a) ô văn bản thuần). "Hẹn giờ" = `PUBLISHED` + `publishedAt` tương lai. Khuyến mãi qua `promoEndsOn` tự ẩn khỏi danh sách |
| ~~`Promotion`~~ | Gộp vào `Post` (`type = PROMOTION`) | — | Một CMS, một URL `/tin-tuc/[slug]` |
| `SiteSetting` | 1 dòng: `siteNameVi/En`, `taglineVi/En`, `storyVi/En` (Giới thiệu), `logoId?`, `zaloUrl?`, `facebookUrl?`, `tiktokUrl?`, `seoTitleVi/En`, `seoDescriptionVi/En`, `ogImageId?` | G2 | Singleton – luôn đúng 1 bản ghi |
| `AuditLog` | `userId`, `action` (`CREATE`/`UPDATE`/`DELETE`/`PUBLISH`/`LOGIN`), `entityType`, `entityId`, `changes` (JSON trước/sau), `createdAt` | G2 | Chỉ ghi thêm, không sửa/xoá; ADMIN xem được |
| `Order` | `code` UK (mã ngắn, vd. `TH-7K3P9`), `status` (`NEW` Mới / `PREPARING` Đang nấu / `DELIVERING` Đang giao – chỉ đơn giao / `COMPLETED` / `CANCELLED`; bước 16), `statusChangedAt`, `cancelReason?` (enum `CancelReason`: hết món / quá tải / ngoài vùng / khách huỷ / không gọi được / khác / `NOT_CONFIRMED` tự huỷ), `cancelNote?` (nội bộ, xoá sau 90 ngày), `fulfillment` (`PICKUP`/`DELIVERY`), `customerName`, `customerPhone`, `deliveryAddress?`, `note?`, `requestedTime?` (null = sớm nhất), `subtotal` (Int VNĐ), **ADR 0003:** `deliveryLat?`/`deliveryLng?` (điểm khách ghim), `distanceMeters?`, `deliveryFee`, `surcharge`, `surchargeLabel?`, `total` (= tiền món + phí + phụ phí, **chốt lúc đặt, không sửa**), `lang`, `consentAt`, `anonymizedAt?` | MVP (ADR 0002, 0003) | Dữ liệu cá nhân → ô đồng ý + chính sách; xoá tên/SĐT/địa chỉ/toạ độ/ghi chú sau 90 ngày |
| `OrderItem` | `orderId` (Cascade), `menuItemId?` (SetNull), `nameVi`, `unitPrice` (Int VNĐ, **đã gồm tuỳ chọn**), `quantity`, `options` (Json?, ADR 0004) | MVP (ADR 0002) | Ảnh chụp tên + giá lúc đặt; giá tính trên máy chủ. `options` = `[{nameVi, nameEn, price}]` topping / sở thích đã chọn |
| `MenuOptionGroup` | `nameVi`, `nameEn?`, `maxSelect?` (null = tuỳ ý, 1 = chọn một), `isActive`, `displayOrder`; nhiều–nhiều với `MenuCategory` | 16/11/2026 (ADR 0004) | Nhóm topping / sở thích, gắn theo danh mục. Migration `20261116064215_add_menu_options` |
| `MenuOption` | `groupId` (Cascade), `nameVi`, `nameEn?`, `price` (Int ≥ 0, 0 = miễn phí), `isAvailable`, `displayOrder` | 16/11/2026 (ADR 0004) | Một lựa chọn = một suất cho một phần món |
| `SiteSetting` (bổ sung) | `orderingEnabled` (mặc định `false`), `deliveryEnabled` (mặc định `false`), `deliveryNoteVi?`, `deliveryNoteEn?`; **ADR 0003:** `deliveryFeePerKm` (5000), `deliveryMaxMeters` (5000), `deliveryMinFee?`, `freeDeliveryFrom?`, `surchargeEnabled`, `surchargeAmount`, `surchargeLabelVi?/En?`; **bước 16:** `autoCancelMinutes` (10, 0 = tắt) | MVP (ADR 0002, 0003) | Công tắc nhận đơn / giao hàng; bảng phí giao theo quãng đường |
| `PageBanner` | `page` (khoá chính, chuỗi trong `PAGE_BANNER_PAGES` – `src/lib/page-banners.ts`: `menu`, `about`, `contact`, `news`; kiểm tra bằng Zod, không dùng enum), `imageId` → `MediaAsset` (`onDelete: Cascade`), `updatedAt` | 21/11/2026 | Ảnh đầu trang của các trang có ảnh; không có dòng = dùng ảnh đầu tiên chuỗi ảnh trang chủ. Migration `20261121082028_add_page_banners` (thay cột `SiteSetting.menuImageId` của `20261121081244_add_menu_page_image` – chép dữ liệu sang rồi xoá cột) |
| `Branch` (bổ sung) | `latitude?`, `longitude?` | MVP (ADR 0003) | Điểm xuất phát tính quãng đường giao; trống = không nhận giao |
| `Reservation` | `customerName`, `phone`, `partySize`, `reservedAt`, `note?`, `consentAt`, `status` | Sau MVP | Dữ liệu cá nhân → cần chính sách & ô đồng ý (D4) |

```mermaid
erDiagram
    Branch ||--o{ SpecialHours : "ngày lễ"
    MediaAsset ||--o{ MenuItem : "ảnh món"
    MediaAsset ||--o{ Post : "ảnh bìa"
    User ||--o{ Post : "tác giả"
    User ||--o{ MediaAsset : "tải lên"
    User ||--o{ AuditLog : "thực hiện"
    Order ||--|{ OrderItem : "gồm"
    MenuItem ||--o{ OrderItem : "món (có thể null)"
```

## 4. Quy tắc truy cập dữ liệu

- Chỉ truy cập DB qua `src/server/db` và lớp DAL (`src/server/dal`) – component không gọi Prisma trực tiếp.
- Mọi dữ liệu ghi vào DB đi qua schema **Zod 4**; giá kiểm tra `z.number().int().nonnegative()`.
- Website công khai chỉ đọc bản ghi `isActive = true` (và `PUBLISHED` với `Post`).
- Mọi thao tác ghi trong CMS ghi kèm một dòng `AuditLog` trong cùng transaction.
- Migration chỉ chạy trên DB local; staging/production chạy `prisma migrate deploy` qua quy trình triển khai (G5).
