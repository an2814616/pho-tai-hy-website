# ADR 0002 – Đặt hàng trực tuyến (giỏ hàng → đơn về CMS)

- **Ngày:** 14/11/2026
- **Trạng thái:** Đã chấp nhận – các giả định ở mục 3 chờ chủ quán xác nhận trước khi bật nhận đơn
- **Người quyết định:** anh Tài (thay mặt chủ quán)
- **Thay đổi:** ADR 0001 – **D4** (MVP không thu thập dữ liệu cá nhân khách)
- **Liên quan:** `docs/requirements/PROJECT_REQUIREMENTS.md`, `SITEMAP.md`, `docs/architecture/DATA_MODEL.md`

## 1. Bối cảnh

Lộ trình và ADR 0001 xếp "Đặt món, thanh toán online" vào **Sau MVP**. Ngày 14/11/2026 (đang ở G2), anh Tài quyết định
đưa **đặt hàng trên website** vào MVP. Phương án gửi giỏ hàng qua Zalo (không lưu đơn trên máy chủ) đã được cân nhắc rồi bỏ,
vì muốn đơn về thẳng CMS để quán quản lý trạng thái.

## 2. Quyết định

| # | Chủ đề | Quyết định | Hệ quả kỹ thuật |
| --- | --- | --- | --- |
| O1 | Đặt món | Khách chọn món vào **giỏ hàng** trên web rồi **gửi đơn**; đơn lưu trong DB | Bảng `Order` + `OrderItem`; giỏ lưu `localStorage` của trình duyệt cho tới khi gửi |
| O2 | Thanh toán | **Trả khi nhận** (tiền mặt / chuyển khoản lúc nhận món). **Không có cổng thanh toán online** | Không cài thư viện mới, không có webhook/khoá bí mật thanh toán. Cổng thanh toán vẫn để sau MVP |
| O3 | Hình thức nhận | **Mang về** và **giao tận nơi** | Thu thêm địa chỉ khi giao; có công tắc bật/tắt giao hàng riêng |
| O4 | Báo đơn mới | **Xem trong CMS** (`/admin/orders`, tự tải lại 15 giây/lần; số đơn mới trên menu admin) | Không gửi email / Zalo OA / Telegram |
| O5 | Giá | **Giá luôn tính lại trên máy chủ** từ `MenuItem` lúc gửi; `OrderItem` lưu ảnh chụp tên + đơn giá | Sửa giá sau này không làm đổi đơn cũ; client không quyết định giá |
| O6 | Quyền CMS | ADMIN + EDITOR xem và đổi trạng thái đơn; chỉ ADMIN bật/tắt nhận đơn | Nhật ký chỉ ghi mã đơn + trạng thái, **không ghi tên/SĐT/địa chỉ** |

**D4 được sửa thành:** đặt bàn vẫn để sau MVP; MVP **có thu dữ liệu cá nhân tối thiểu để xử lý đơn hàng**
(tên, số điện thoại, địa chỉ giao nếu chọn giao, ghi chú), kèm ô đồng ý bắt buộc và chính sách quyền riêng tư cập nhật.

## 3. Giả định mặc định (chủ quán sửa nếu sai)

- ~~**Phí giao không tính trên web.** Chủ quán nhập ghi chú vùng giao / phí trong CMS; quán gọi báo phí khi xác nhận đơn.~~ → **Thay bởi ADR 0003** (14/11/2026): phí giao tính theo quãng đường trên bản đồ, khách thấy tổng tiền cuối trước khi đặt.
  Tổng trên web ghi là "tạm tính".
- **Chỉ nhận đơn khi quán đang mở** (theo giờ mở cửa + ngày nghỉ trong CMS). Giờ nhận: "sớm nhất" hoặc mốc 15 phút trong giờ mở cửa hôm nay.
- **Nhận đơn mặc định TẮT.** ADMIN tự bật khi chủ quán đã sẵn sàng (có người trực đơn, đã trả lời câu N3 trong `CONTENT_CHECKLIST.md`).
- **Dữ liệu khách lưu 90 ngày**, sau đó xoá tên / SĐT / địa chỉ / ghi chú; giữ món + tổng tiền để thống kê.
- Trang xác nhận đơn công khai theo mã đơn **không hiện SĐT / địa chỉ**.
- Chống spam: ô bẫy (honeypot) + giới hạn số đơn theo IP trong bộ nhớ (1 tiến trình – xem lại ở G5).

## 4. Pháp lý – phải xong trước khi bật nhận đơn

- Luật BVDLCN 2025 / NĐ 356/2025/NĐ-CP: ô đồng ý bắt buộc, nêu mục đích (xử lý đơn), thời hạn lưu (90 ngày), người được xem,
  cách yêu cầu sửa/xoá. Trang chính sách quyền riêng tư phải cập nhật tương ứng.
- Thương mại điện tử: website cho đặt hàng (dù trả khi nhận) có thể phát sinh **nghĩa vụ thông báo website với Bộ Công Thương**.
  Cần kế toán / luật sư kiểm tra tại thời điểm go-live.
- Không phải tư vấn pháp lý – cần người có chuyên môn rà lại (cùng mục N4).

## 5. Hệ quả

- Lộ trình MVP dài thêm ~7 bước nhỏ (tài liệu → schema → giỏ → gửi đơn → CMS đơn → cấu hình → pháp lý), làm trong G2.
- Thêm route công khai `/gio-hang`, `/dat-hang/[code]` (+ `/en/cart`, `/en/order/[code]`), đều `noindex`; CMS thêm `/admin/orders`.
- G3 thêm kịch bản thử: chủ quán nhận và xử lý một đơn trên điện thoại.
- G5 thêm: job định kỳ xoá dữ liệu khách quá 90 ngày, giới hạn tần suất dùng chung khi chạy nhiều tiến trình, đơn hàng nằm trong bản sao lưu.
- Ngoài phạm vi (vẫn sau MVP): thanh toán online, tài khoản khách, mã giảm giá, tính phí ship tự động, thông báo đơn qua email/Zalo, đặt bàn.
