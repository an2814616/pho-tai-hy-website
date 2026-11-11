# ADR 0001 – Phạm vi G1 (MVP) Website & CMS Phở Tài Hy

- **Ngày:** 12/11/2026
- **Trạng thái:** Đã chấp nhận một phần – còn 4 câu hỏi mở (mục 4)
- **Người quyết định:** anh Tài (thay mặt chủ quán)
- **Liên quan:** `docs/requirements/PROJECT_REQUIREMENTS.md`, `SITEMAP.md`, `docs/architecture/DATA_MODEL.md`

## 1. Bối cảnh

Lộ trình yêu cầu chốt phạm vi với chủ quán trước khi viết code tính năng (G1). Mốc mong muốn: ra mắt
trước **Tết Đinh Mùi (~6/2/2027)**; với lộ trình 8–12 tuần, G1 phải đóng **trước 30/11/2026**.

## 2. Quyết định đã chốt

| # | Chủ đề | Quyết định | Hệ quả kỹ thuật |
| --- | --- | --- | --- |
| D1 | Số chi nhánh | **1 chi nhánh** | Vẫn giữ bảng `Branch` (1 dòng) để mở rộng sau; UI không cần chọn chi nhánh |
| D2 | Bảng giá | **Một giá chung** | `MenuItem.price` (Int, VNĐ); không cần bảng giá theo chi nhánh |
| D3 | Ngôn ngữ | **Song ngữ vi/en ngay từ đầu** | Trường văn bản tách cột `*Vi` (bắt buộc) / `*En` (tuỳ chọn); URL tiếng Việt ở gốc, tiếng Anh dưới `/en` |
| D4 | Đặt bàn online | **Để sau MVP** | MVP **không thu thập dữ liệu cá nhân khách**; trang Liên hệ chỉ có nút gọi / Zalo / chỉ đường |
| D5 | Ưu tiên thiết bị | **Mobile-first** | Thiết kế từ màn 360px trở lên; nút gọi/chỉ đường luôn trong tầm ngón cái |
| D6 | Đồng bộ POS | Mặc định **nhập tay trong CMS** cho đến khi có câu trả lời Q3 | Không làm module tích hợp trong MVP |

### Chi tiết D3 – song ngữ

- Tiếng Việt là ngôn ngữ mặc định, URL không tiền tố: `/thuc-don`. Tiếng Anh: `/en/menu`.
- Mỗi trang có thẻ `hreflang` vi/en và nút chuyển ngôn ngữ giữ đúng trang tương ứng.
- Nếu nội dung `*En` trống → hiển thị bản tiếng Việt kèm ghi chú nhỏ, không trả lỗi 404.
- Slug (đường dẫn món/danh mục/bài viết) dùng **một slug tiếng Việt không dấu** chung cho cả hai ngôn ngữ.
- Chuỗi giao diện cố định (nút, nhãn) lưu trong file từ điển `vi`/`en` trong code, không lưu DB.

### Chi tiết D4 – dữ liệu cá nhân

MVP không có form gửi thông tin khách → giảm nghĩa vụ theo Luật BVDLCN 2025 / NĐ 356/2025/NĐ-CP.
Trang **Chính sách quyền riêng tư** vẫn có trong MVP (cookie, công cụ thống kê, liên hệ). Khi làm đặt bàn
(sau MVP) phải bổ sung ô đồng ý, mục đích thu thập, thời hạn lưu trữ.

## 3. Đề xuất chờ anh duyệt (chưa phải quyết định)

| # | Chủ đề | Đề xuất | Lý do |
| --- | --- | --- | --- |
| P1 | Đường dẫn tiếng Việt | Đổi route hiện tại (`/menu`, `/about`…) sang slug tiếng Việt (`/thuc-don`, `/gioi-thieu`…) ở G2 | Tốt cho SEO tiếng Việt, khớp ví dụ trong lộ trình |
| P2 | Nơi lưu ảnh | Ổ đĩa VPS + sao lưu hằng ngày ra ngoài (MVP); cân nhắc Cloudflare R2 khi lượng ảnh lớn | Ít dịch vụ phải quản lý; 1 chi nhánh, ảnh không nhiều |
| P3 | Soạn thảo bài viết | Trình soạn thảo đơn giản lưu dạng JSON/Markdown, không cho chèn HTML tuỳ ý | Chủ quán dễ dùng, tránh lỗ hổng XSS |
| P4 | Khuyến mãi | Bảng `Promotion` riêng, có ngày bắt đầu/kết thúc, tự ẩn khi hết hạn | Theo yêu cầu "chương trình có ngày bắt đầu/kết thúc" |

## 4. Câu hỏi còn mở – cần chủ quán trả lời trước 30/11/2026

| # | Câu hỏi | Ảnh hưởng nếu chưa có câu trả lời | Trả lời |
| --- | --- | --- | --- |
| Q1 | **Ai sẽ cập nhật thực đơn và bài viết hằng ngày?** (tên, vai trò, mức quen dùng máy tính/điện thoại) | Không thiết kế được CMS cho đúng người dùng; không tạo được tài khoản ADMIN/EDITOR đầu tiên; G3 cần chính người này thử nghiệm | |
| Q2 | **Đã có tên miền, logo bản gốc (vector) và ảnh món chất lượng tốt chưa?** | Thiếu logo/ảnh là nút thắt lớn nhất; tên miền cần đăng ký đứng tên doanh nghiệp và chờ xác minh | |
| Q3 | **Quán dùng phần mềm bán hàng (POS) nào? Có muốn thực đơn trên web tự cập nhật theo POS không?** | Nếu có → thêm cả một module tích hợp, kéo dài lộ trình; mặc định hiện tại: nhập tay (D6) | |
| Q4 | **Ngân sách hằng tháng cho VPS, tên miền, lưu trữ ảnh là bao nhiêu? Có giữ mốc ra mắt trước Tết (~6/2/2027) không?** | Quyết định vị trí VPS (VN/Singapore), nơi lưu ảnh (P2) và độ ưu tiên công việc | |

## 5. Hệ quả

- Schema Prisma hiện tại (`init_core_schema`) đã theo D1–D3.
- G2 chỉ bắt đầu khi Q1–Q4 có câu trả lời **hoặc** anh Tài chấp nhận giả định mặc định (D6, P2) bằng văn bản trong file này.
- Mọi thay đổi phạm vi sau này ghi thành ADR mới (`0002-...md`), không sửa đè quyết định cũ.
