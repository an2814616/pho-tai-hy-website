# Yêu cầu Dự án Website & CMS Phở Tài Hy

> Cập nhật 12/11/2026 theo quyết định G1 – xem `docs/architecture/decisions/0001-g1-scope.md`.
> Cập nhật 14/11/2026: thêm **đặt hàng trực tuyến** vào MVP – xem `docs/architecture/decisions/0002-online-ordering.md`.

## 0. Quyết định G1 đã chốt

| Chủ đề | Quyết định |
| :--- | :--- |
| Chi nhánh | 1 chi nhánh |
| Bảng giá | Một giá chung (VNĐ, số nguyên) |
| Ngôn ngữ | **Song ngữ vi/en ngay từ đầu** (vi mặc định, en dưới `/en`) |
| Đặt bàn online | **Sau MVP** |
| Đặt hàng online | **Có trong MVP** (ADR 0002): giỏ hàng → đơn về CMS; trả khi nhận; mang về + giao tận nơi. Thu tên/SĐT/địa chỉ tối thiểu, có ô đồng ý |
| Thiết bị | **Ưu tiên di động** (mobile-first, từ màn 360px) |

## 1. Phạm vi phát triển bản đầu (MVP)

| Phân vùng | Tính năng | Phạm vi MVP |
| :--- | :--- | :---: |
| **Website (Public)** | Trang chủ (ảnh chủ đạo, món nổi bật, thông tin chi nhánh, nút gọi điện / Zalo / chỉ đường) | Có |
| | Thực đơn (danh mục, giá VNĐ, ảnh, mô tả, nhãn "hết món" / "món nổi bật") | Có |
| | Chi nhánh & liên hệ (địa chỉ, giờ mở cửa, bản đồ Google Maps, SĐT, Zalo, ảnh quán) | Có |
| | Giới thiệu (câu chuyện thương hiệu Phở Tài Hy) | Có |
| | Tin tức & khuyến mãi (bài viết, ưu đãi có ngày bắt đầu/kết thúc) | Có |
| | Chính sách quyền riêng tư (Luật BVDLCN 2025 & NĐ 356/2025/NĐ-CP) | Có |
| | Song ngữ vi/en cho toàn bộ trang công khai | **Có** |
| | SEO: schema.org `Restaurant` + `Menu`, sitemap.xml, ảnh chia sẻ mạng xã hội, `hreflang` | Có |
| | Đặt bàn trực tuyến | **Sau MVP** |
| | Đặt hàng: giỏ hàng, gửi đơn (mang về / giao tận nơi), trả khi nhận, trang xác nhận theo mã đơn | **Có** (ADR 0002) |
| | Thanh toán online (cổng thanh toán) | Sau MVP |
| | Tuyển dụng | Sau MVP |
| **CMS (Quản trị)** | Đăng nhập & phân quyền (Better Auth; ADMIN = chủ quán, EDITOR = biên tập; không mở đăng ký tự do) | Có |
| | Quản lý thực đơn (thêm/sửa món vi/en, sắp xếp, ẩn/hiện, đánh dấu hết món, món nổi bật) | Có |
| | Quản lý chi nhánh & giờ mở cửa (ngày thường, ngày lễ Tết) | Có |
| | Quản lý bài viết & khuyến mãi (vi/en, ảnh bìa, nháp / hẹn giờ / đã đăng) | Có |
| | Thư viện ảnh (tải lên, tự nén WebP, tạo nhiều kích thước, chú thích ảnh vi/en) | Có |
| | Cấu hình website & SEO (tên, logo, mạng xã hội, SEO mặc định vi/en) | Có |
| | Nhật ký hoạt động (ai sửa gì, lúc nào) | Có |
| | Đơn hàng: danh sách theo trạng thái, tự tải lại, xác nhận / hoàn tất / huỷ; bật/tắt nhận đơn & giao hàng | **Có** (ADR 0002) |
| | Hộp thư đặt bàn / liên hệ | Sau MVP (cùng đặt bàn) |

## 2. Yêu cầu phi chức năng

| Nhóm | Yêu cầu |
| :--- | :--- |
| Di động | Dùng tốt trên màn 360px; vùng chạm tối thiểu 44×44px; nút gọi/chỉ đường cố định ở cạnh dưới màn hình |
| Hiệu năng | Trang chủ và thực đơn tải nhanh trên 4G (ảnh WebP nhiều kích cỡ, lazy-load); mục tiêu Lighthouse Mobile ≥ 90 |
| Song ngữ | Nội dung `*En` trống → hiển thị tiếng Việt, không lỗi; nút chuyển ngôn ngữ giữ đúng trang |
| Bảo mật | Zod cho mọi dữ liệu vào; không mở đăng ký; nhật ký thay đổi; không đưa bí mật vào code |
| Đơn hàng | Giá tính lại trên máy chủ; chống spam (honeypot + giới hạn tần suất); dữ liệu khách xoá sau 90 ngày; nhật ký không chứa dữ liệu khách |
| Khả dụng CMS | Chủ quán tự cập nhật một món (giá, hết món) trên điện thoại trong < 1 phút (thước đo cổng G3) |

## 3. Các quyết định còn mở (G1 Gate)

Đã chốt: chi nhánh & bảng giá, song ngữ, đặt bàn, đặt hàng online (xem mục 0). Còn mở – chi tiết và nơi ghi câu trả lời ở ADR 0001, mục 4:

1. **Người cập nhật nội dung** hằng ngày là ai?
2. **Tên miền, logo gốc, ảnh món** đã có chưa?
3. **POS**: phần mềm nào, có cần đồng bộ thực đơn không? (mặc định: nhập tay trong CMS)
4. **Ngân sách hằng tháng & mốc ra mắt** (VPS Việt Nam/Singapore, nơi lưu ảnh, kịp Tết ~6/2/2027?)

## 4. Tài liệu G1 liên quan

- Sơ đồ trang: `docs/requirements/SITEMAP.md`
- Phác thảo giao diện: `docs/design/WIREFRAMES.md`
- Mô hình dữ liệu: `docs/architecture/DATA_MODEL.md`
- Danh sách nội dung: `docs/requirements/CONTENT_CHECKLIST.md`
- Nhật ký quyết định: `docs/architecture/decisions/0001-g1-scope.md`, `0002-online-ordering.md`
