# Phác thảo giao diện (Wireframes) – Phở Tài Hy

> **Mobile-first:** mọi khung dưới đây vẽ cho màn hình điện thoại ~360px trước. Máy tính bảng / máy tính
> chỉ mở rộng bố cục (nhiều cột hơn), không thêm chức năng riêng.
> Khung ASCII thể hiện bố cục và thứ tự ưu tiên, **không** phải thiết kế màu sắc/hình ảnh cuối cùng.

## 0. Nguyên tắc chung

| Nguyên tắc | Cụ thể |
| --- | --- |
| Hành động chính trong tầm ngón cái | Thanh cố định cạnh dưới: `📞 Gọi` · `💬 Zalo` · `📍 Chỉ đường` |
| Vùng chạm | Tối thiểu 44×44px, cách nhau ≥ 8px |
| Chữ | Cỡ chữ thân ≥ 16px; giá in đậm, định dạng `65.000đ` (vi) / `65,000 VND` (en) |
| Song ngữ | Nút `VI | EN` ở header, chuyển sang đúng trang tương ứng |
| Ảnh | WebP, tỉ lệ cố định (4:3 món, 16:9 ảnh bìa) để không nhảy bố cục |
| Trạng thái món | `Hết món` = ảnh mờ + nhãn xám, vẫn hiển thị; `Nổi bật` = nhãn đỏ |
| Màu thương hiệu | Nền kem `#fdfbf7`, chữ `#1c1917`, nhấn đỏ `red-700` (theo trang chủ hiện tại; chốt khi có logo) |

## 1. Trang chủ – `/` · `/en`

```text
┌────────────────────────────────┐
│ [LOGO] Phở Tài Hy     VI|EN  ☰ │  ← header dính khi cuộn
├────────────────────────────────┤
│                                │
│   [ ẢNH CHỦ ĐẠO – TÔ PHỞ ]     │  16:9
│                                │
│  Phở Tài Hy                    │
│  Hương vị phở gia truyền       │
│  ┌───────────┐ ┌────────────┐  │
│  │ Xem thực  │ │ Chỉ đường  │  │
│  │   đơn     │ │            │  │
│  └───────────┘ └────────────┘  │
├────────────────────────────────┤
│ 🕒 Hôm nay: 6:00 – 22:00       │
│    ● Đang mở cửa               │
│ 📍 123 Đường ABC, Quận …       │
├────────────────────────────────┤
│ MÓN NỔI BẬT                    │
│ ┌──────────┐ ┌──────────┐ ⟶    │  ← cuộn ngang
│ │ [ảnh]    │ │ [ảnh]    │      │
│ │Phở tái   │ │Phở chín  │      │
│ │ 65.000đ  │ │ 60.000đ  │      │
│ └──────────┘ └──────────┘      │
├────────────────────────────────┤
│ KHUYẾN MÃI ĐANG DIỄN RA        │
│ ┌────────────────────────────┐ │
│ │ [ảnh bìa] Giảm 10% sáng T2 │ │
│ │ đến 31/12                  │ │
│ └────────────────────────────┘ │
├────────────────────────────────┤
│ Câu chuyện Phở Tài Hy  →       │
├────────────────────────────────┤
│ Footer: địa chỉ · giờ · MXH ·  │
│ Chính sách quyền riêng tư      │
├────────────────────────────────┤
│  📞 Gọi  │  💬 Zalo │ 📍 Đường │  ← thanh cố định (chỉ di động)
└────────────────────────────────┘
```

## 2. Thực đơn – `/thuc-don` · `/en/menu`

```text
┌────────────────────────────────┐
│ [LOGO]                VI|EN  ☰ │
├────────────────────────────────┤
│ Thực đơn                       │
│ [Phở] [Món thêm] [Đồ uống] ⟶   │  ← tab danh mục dính, cuộn ngang
├────────────────────────────────┤
│ PHỞ                            │
│ ┌──────┬─────────────────────┐ │
│ │[ảnh] │ Phở tái    ★Nổi bật │ │
│ │ 4:3  │ Bò tái, nước dùng…  │ │
│ │      │            65.000đ  │ │
│ └──────┴─────────────────────┘ │
│ ┌──────┬─────────────────────┐ │
│ │[ảnh] │ Phở gầu   (Hết món) │ │  ← ảnh mờ, chữ xám
│ │ mờ   │ …                   │ │
│ │      │            70.000đ  │ │
│ └──────┴─────────────────────┘ │
│ MÓN THÊM                       │
│ …                              │
├────────────────────────────────┤
│  📞 Gọi  │  💬 Zalo │ 📍 Đường │
└────────────────────────────────┘
```

- Bản `/en/menu`: tên `nameEn` (trống → dùng `nameVi`), giá `65,000 VND`.
- Máy tính: danh mục thành cột trái cố định, món hiển thị lưới 2–3 cột.

## 3. Liên hệ & chi nhánh – `/lien-he` · `/en/contact`

```text
┌────────────────────────────────┐
│ [LOGO]                VI|EN  ☰ │
├────────────────────────────────┤
│ [ẢNH MẶT TIỀN QUÁN]            │
├────────────────────────────────┤
│ Phở Tài Hy                     │
│ 📍 123 Đường ABC, Quận …       │
│ 📞 0900 000 000                │
├────────────────────────────────┤
│ GIỜ MỞ CỬA                     │
│ Hằng ngày     6:00 – 22:00     │
│ ⚠ 30 Tết – mùng 3: nghỉ        │  ← từ SpecialHours
├────────────────────────────────┤
│ [ BẢN ĐỒ GOOGLE MAPS nhúng ]   │
│ ┌────────────────────────────┐ │
│ │   Mở Google Maps chỉ đường │ │
│ └────────────────────────────┘ │
├────────────────────────────────┤
│ Facebook · Zalo OA · TikTok    │
├────────────────────────────────┤
│  📞 Gọi  │  💬 Zalo │ 📍 Đường │
└────────────────────────────────┘
```

MVP **không** có form gửi thông tin (đặt bàn để sau) → không thu thập dữ liệu cá nhân.

## 4. CMS – danh sách món (điện thoại) – `/admin/menu`

```text
┌────────────────────────────────┐
│ ☰ Quản trị        Tài (ADMIN)  │
├────────────────────────────────┤
│ Thực đơn          [+ Thêm món] │
│ Danh mục: [Phở ▼]   🔍 Tìm…    │
├────────────────────────────────┤
│ ≡ [ảnh] Phở tái      65.000đ   │
│        Còn món [■■■□] Hiện ●   │  ← công tắc bật/tắt 1 chạm
│ ≡ [ảnh] Phở gầu      70.000đ   │
│        Hết món [□□□□] Hiện ●   │
│ ≡ [ảnh] Phở chín     60.000đ   │
│        Còn món [■■■□] Ẩn  ○    │
│                                │
│ ≡ = kéo để sắp xếp thứ tự      │
└────────────────────────────────┘
```

Mục tiêu G3: chủ quán **đổi giá / đánh dấu hết món trên điện thoại trong < 1 phút**.

## 5. CMS – sửa món (song ngữ) – `/admin/menu/[id]`

```text
┌────────────────────────────────┐
│ ← Sửa món                [Lưu] │
├────────────────────────────────┤
│ [ ẢNH MÓN ]  (Đổi ảnh)         │
├────────────────────────────────┤
│ Danh mục   [Phở ▼]             │
│ Giá (VNĐ)  [ 65000        ]    │  ← chỉ số nguyên ≥ 0
├────────────────────────────────┤
│  [ Tiếng Việt * ] [ English ]  │  ← tab trên di động
│ Tên món *  [Phở tái         ]  │
│ Mô tả *    [Bò tái thái mỏng…]  │
│                                │
│ (tab English: Name, Description│
│  – được để trống, web hiện     │
│  bản tiếng Việt thay thế)      │
├────────────────────────────────┤
│ Đường dẫn  pho-tai  (tự tạo)   │
│ ☑ Còn món   ☐ Nổi bật  ☑ Hiện  │
└────────────────────────────────┘
```

- Máy tính: hai cột **Tiếng Việt | English** đặt cạnh nhau thay vì tab.
- Lỗi nhập (Zod) hiện ngay dưới ô, bằng tiếng Việt.
- Tab English có dấu `●` cảnh báo khi còn trống để biên tập viên biết cần dịch.
