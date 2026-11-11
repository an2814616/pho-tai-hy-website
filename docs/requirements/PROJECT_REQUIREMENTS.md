# Yêu cầu Dự án Website & CMS Phở Tài Hy

## 1. Phạm vi phát triển bản đầu (MVP)

| Phân vùng | Tính năng | Phạm vi MVP |
| :--- | :--- | :---: |
| **Website (Public)** | Trang chủ (Hero banner, món nổi bật, định vị chi nhánh, gọi điện/chỉ đường) | Có |
| | Thực đơn (Phân loại danh mục, giá VNĐ, ảnh, nhãn "hết món" / "món mới") | Có |
| | Chi nhánh (Địa chỉ, giờ mở cửa, bản đồ Google Maps, SĐT, ảnh quán) | Có |
| | Giới thiệu (Câu chuyện thương hiệu Phở Tài Hy) | Có |
| | Tin tức & khuyến mãi (Bài viết, sự kiện, ưu đãi có ngày bắt đầu/kết thúc) | Có |
| | Chính sách quyền riêng tư (Tuân thủ Luật BVDLCN 2025 & NĐ 356/2025/NĐ-CP) | Có |
| | Đặt bàn / Liên hệ trực tuyến | Chốt ở G1 |
| | Đa ngôn ngữ (Tiếng Việt / Tiếng Anh cho khách quốc tế) | Chốt ở G1 |
| **CMS (Quản trị)** | Đăng nhập & phân quyền (Better Auth: Chủ quán & Biên tập viên, không mở đăng ký tự do) | Có |
| | Quản lý thực đơn (Thêm/sửa món, sắp xếp, ẩn/hiện, gắn tag hết món) | Có |
| | Quản lý chi nhánh & giờ mở cửa (Lịch ngày thường và ngày lễ Tết) | Có |
| | Quản lý bài viết & khuyến mãi (Rich text, lịch hẹn giờ đăng) | Có |
| | Thư viện Media (Tải ảnh, tự nén WebP, tạo đa kích thước) | Có |
| | Cấu hình SEO & Website (Title, meta, Schema.org Restaurant/Menu, Google Business) | Có |
| | Nhật ký hoạt động (Audit log: ghi nhận ai sửa gì, lúc nào) | Có |

---

## 2. Các quyết định cần chốt với Chủ quán (G1 Gate)

1. **Chi nhánh & Bảng giá**: Quán có bao nhiêu chi nhánh? Bảng giá đồng nhất hay giá khác nhau theo mặt bằng?
2. **Tích hợp POS**: Nhập tay trên CMS hay có API đồng bộ từ phần mềm quản lý bán hàng?
3. **Song ngữ**: Chỉ tiếng Việt hay cần song ngữ `vi / en` ngay từ đầu (ảnh hưởng cấu trúc DB)?
4. **Đặt bàn trực tuyến**: Không có / Form gửi mail - Zalo / Quy trình xác nhận qua SMS?
5. **Lưu trữ hình ảnh**: Lưu trực tiếp trên ổ cứng VPS hay Cloud Object Storage (Cloudflare R2 / AWS S3)?
6. **Vị trí hạ tầng VPS**: Đặt tại Việt Nam (Viettel/FPT/VNPT) hay Singapore?
7. **Tên miền & Pháp lý**: Đăng ký tên miền `.vn` chính chủ thương hiệu; tuân thủ Nghị định 356/2025/NĐ-CP về bảo vệ dữ liệu cá nhân khách hàng.

