# ADR 0003 – Phí giao theo quãng đường trên bản đồ, tổng tiền chốt khi đặt

- **Ngày:** 2026-11-14
- **Trạng thái:** Đã chấp nhận (anh Tài duyệt: dùng Goong, 5.000đ/km theo km thật)
- **Thay đổi:** ADR 0002 – giả định "Phí giao không tính trên web, quán gọi báo phí khi xác nhận" **bị bỏ**

## 1. Bối cảnh

ADR 0002 để quán gọi báo phí giao sau khi khách đặt. Chủ quán yêu cầu: **khách phải thấy tổng tiền cuối cùng
trước khi bấm đặt; quán không bao giờ báo phí ship sau rồi cộng thêm.** Mọi chênh lệch phát sinh về sau quán chịu,
hoặc đã được báo công khai trước khi đặt (phụ phí mưa / cao điểm hiện thành dòng riêng).

Chủ quán gửi kèm tài liệu tham khảo (cách làm của GrabFood / ShopeeFood). Bảng dưới ghi ý nào được áp dụng.

## 2. Quyết định

| # | Quyết định |
|---|---|
| D1 | Phí giao = **quãng đường xe máy** (Goong DistanceMatrix, `vehicle=bike`) từ toạ độ quán tới điểm khách **ghim trên bản đồ** × **5.000đ/km**. Km làm tròn lên 0,1 km, phí làm tròn lên 1.000đ (3,2 km = 16.000đ). Không dùng đường chim bay để tính tiền |
| D2 | Bán kính giao tối đa theo quãng đường, mặc định **5 km** (phở đi xa bánh nở, nước nguội). Xa hơn → không nhận giao, khách chọn mang về |
| D3 | CMS chỉnh được: đơn giá/km, bán kính, phí tối thiểu (tuỳ chọn), mức tiền món được miễn phí giao (tuỳ chọn) |
| D4 | Phụ phí mưa / cao điểm: nhân viên trực (ADMIN + EDITOR) bật/tắt tay; chỉ ADMIN sửa số tiền + tên. Chỉ áp cho đơn giao, hiện thành dòng riêng **trước khi đặt** |
| D5 | **Báo giá ký số:** máy chủ tính quãng đường rồi trả báo giá ký HMAC (toạ độ khách, toạ độ quán, số mét, hết hạn 60 phút). Trình duyệt không sửa được quãng đường |
| D6 | **Tổng tiền chốt:** khi đặt, máy chủ tính lại tiền món (giá DB) + phí giao + phụ phí và so với tổng khách đã thấy trên nút "Đặt món · …đ". Khác → **không tạo đơn**, hiện tổng mới để khách bấm lại. Đơn lưu cố định `deliveryFee`, `surcharge`, `total`; CMS **không có chỗ sửa phí** |
| D7 | Dịch vụ bản đồ: **Goong** (công ty Việt Nam – toạ độ khách không chuyển ra nước ngoài, địa chỉ tiếng Việt). Khoá API chỉ ở máy chủ (`GOONG_API_KEY`); bản đồ trình duyệt dùng khoá maptiles công khai (`NEXT_PUBLIC_GOONG_MAPTILES_KEY`) + thư viện `maplibre-gl` (đã duyệt), chỉ tải khi khách chọn giao |
| D8 | Chống tốn phí: action bản đồ chỉ chạy khi quán đang nhận đơn giao, giới hạn 60 lần / 10 phút / IP, điểm chắc chắn ngoài vùng (đường chim bay > bán kính) không gọi Goong |
| D9 | Toạ độ điểm giao + số mét lưu cùng đơn, **xoá cùng dữ liệu khách sau 90 ngày**. Điểm giao "lưu cho lần sau" chỉ nằm trong trình duyệt của khách (không tài khoản) |
| D10 | Thiếu toạ độ quán hoặc khoá Goong → web tự coi như **không nhận giao** (chỉ mang về), không bao giờ nhận đơn giao mà chưa có giá |

## 3. Ý từ tài liệu tham khảo

| Ý | Quyết định |
|---|---|
| Bảng phí cố định, không lấy giá thực tế của hãng giao | ✅ D1 (đơn giá/km cố định do quán đặt) |
| Ghim bản đồ, quãng đường thực tế | ✅ D1, D7 |
| Miễn phí ship theo giá trị đơn, phụ phí mưa bật tay | ✅ D3, D4 |
| Bán kính 4–5 km | ✅ D2 |
| Lưu địa chỉ khách quen | ✅ D9 (trên máy khách) |
| Giai đoạn 1 đặt qua Zalo | ❌ Hệ thống đơn trong CMS (ADR 0002) đã tốt hơn |
| Trạng thái Đang nấu / Đang giao, tự huỷ sau 7 phút, chuông CMS, lý do huỷ | ✅ Bước 16 (14/11/2026) – tự huỷ mặc định **10 phút** (anh Tài chọn, 7 phút dễ mất đơn giờ cao điểm), gộp "Đã xác nhận" vào "Đang nấu" |
| VietQR + đối soát webhook, chống boom theo SĐT, báo Zalo, gọi tài xế qua API | ⏭ Sau go-live khi có đơn thật – cần dịch vụ ngoài, chi phí, rà pháp lý |

## 4. Hệ quả

- Chính sách quyền riêng tư thêm: toạ độ điểm giao, gửi tới Goong để tính đường, xoá sau 90 ngày.
- Header `Permissions-Policy` cho phép `geolocation=(self)` (nút "Dùng vị trí hiện tại").
- Chi phí Goong theo lượt gọi – xem bảng giá khi đăng ký; theo dõi ở G5.
- Đổi khoá maptiles cần build lại (biến `NEXT_PUBLIC_` được nhúng lúc build).
