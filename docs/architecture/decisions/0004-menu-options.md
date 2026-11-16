# ADR 0004 – Topping & tuỳ chọn món khi đặt online

- **Ngày:** 2026-11-16
- **Trạng thái:** Đã chấp nhận (anh Tài duyệt: thêm topping / sở thích phục vụ như CukCuk)

## 1. Bối cảnh

Khách gọi phở hay dặn thêm: thêm tái, thêm bò viên, ít hành, không giá, bánh mềm… Trước đây chỉ ghi được vào ô
"Ghi chú" của cả đơn – bếp dễ sót, quán không thu được tiền topping. Cần cho khách chọn ngay khi thêm món.

## 2. Quyết định

| # | Quyết định |
|---|---|
| D1 | **Nhóm tuỳ chọn** (`MenuOptionGroup`) gắn theo **danh mục** (nhiều–nhiều), không gắn từng món: thực đơn phở có nhiều món cùng topping, quán chỉ khai một lần |
| D2 | Mỗi **lựa chọn** (`MenuOption`) có giá cộng thêm **≥ 0** cho 1 phần món. Giá 0 = sở thích phục vụ miễn phí (Ít hành, Không giá). Có cờ "Còn" để tạm hết |
| D3 | `maxSelect`: `null` = chọn tuỳ ý, `1` = chọn một (vd. Bánh mềm / Bánh cứng), N = tối đa N. Không có nhóm bắt buộc (khách bấm thêm món không chọn gì vẫn được) |
| D4 | Mỗi lựa chọn tính **một suất** cho một phần món (không có "thêm tái ×2" trong cùng một phần). Muốn nhiều hơn → ghi chú |
| D5 | Giỏ hàng: **cùng món + cùng bộ lựa chọn = một dòng**; khác bộ lựa chọn = dòng riêng. Khoá dòng `lineKey(slug, ids đã sắp xếp)`; món không có lựa chọn giữ khoá = slug nên giỏ cũ vẫn dùng được |
| D6 | **Máy chủ tính lại:** khi đặt, máy chủ dựng lại nhóm từ DB, kiểm tra từng id thuộc nhóm đang bật của danh mục món, còn bán, không vượt `maxSelect`; đơn giá = giá món + tổng giá lựa chọn. Sai → bỏ dòng khỏi giỏ / báo đổi giá như món hết (ADR 0003 D6 vẫn áp: tổng khác → không tạo đơn) |
| D7 | Đơn lưu **ảnh chụp** tên + giá lựa chọn trong `OrderItem.options` (JSON); `unitPrice` đã gồm lựa chọn. Sửa / xoá nhóm sau đó không làm đổi đơn cũ |
| D8 | CMS: ADMIN + EDITOR thêm / sửa nhóm (như sửa thực đơn), chỉ ADMIN xoá nhóm. Sửa giữ id lựa chọn cũ (giỏ khách không lệch); dòng bị bỏ khỏi form thì xoá. Ghi nhật ký `MenuOptionGroup` |
| D9 | Thẻ đơn trong CMS in topping **đậm, màu đỏ** dưới tên món để bếp không sót |

## 3. Hệ quả

- Migration `20261116064215_add_menu_options` chỉ thêm bảng / cột (không đụng dữ liệu cũ).
- Món có lựa chọn: nút "+" trên thực đơn luôn mở bảng chọn (điện thoại: trượt lên từ đáy), số trên nút = tổng phần món đó
  trong giỏ (mọi bộ lựa chọn). Chỉnh số lượng từng bộ ở trang Giỏ hàng.
- Chưa làm: nhóm bắt buộc chọn, lựa chọn gắn riêng từng món, số lượng trên từng lựa chọn. Thêm sau nếu quán cần.
