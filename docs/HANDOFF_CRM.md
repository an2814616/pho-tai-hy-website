# Bàn giao: cài CRM Tài Hy 0.13.0 cạnh web photaihy.vn

> Viết cho AI của anh Tài (và người vận hành) đọc để làm tiếp. Đọc riêng file này là đủ, không cần xem repo web.
> Cập nhật: 22/12/2026. Người làm: anh An, cùng Claude Code trên máy của An.

## 1. Trạng thái

**CRM CHƯA chạy trên VPS.** Phần chuẩn bị đã xong và đã diễn tập trọn bộ trên Docker của máy An. Các bước trên VPS đang chờ An gõ lệnh.

Số bước theo `GUI_AN_CAI_CRM.md`:

| Bước | Việc | Ai làm | Trạng thái |
|---|---|---|---|
| 1 | DNS: bản ghi A `thanhvien.photaihy.vn` | An | **Chưa.** Kiểm tra ngày 22/12: chưa có bản ghi |
| 2 | Chép gói lên VPS, giải nén | An | **Chưa** |
| 3–5 | Chạy lệnh cài, điền cấu hình, chạy lại | An | **Chưa** trên VPS. Diễn tập: đạt |
| 6 | Caddy | Claude sửa file, An đưa lên VPS | Đã sửa `Caddyfile` ở nhánh `feat/crm-caddy`. **Chưa** gộp vào `main`, **chưa** lên VPS |
| 7 | Kiểm tra hai trang | An, Claude | **Chưa** trên VPS. Diễn tập: đạt |
| 8 | Mật khẩu quản lý lần đầu | An đọc trực tiếp cho anh Tài | **Chưa** |
| 9 | Sao lưu lên Google Drive mỗi tối | Chưa giao | **Chưa.** VPS chưa có lịch chép lên Google Drive. An chọn tách thành việc riêng, cho cả web và CRM |

Kết quả thật của bước 5 và 7: *chưa có, sẽ ghi vào đây khi cài xong.*

## 2. Sơ đồ và vị trí

```
Khách ─HTTPS─> Caddy (khối Docker của web, cổng 80/443)
                 ├─ photaihy.vn            -> web:3000
                 └─ thanhvien.photaihy.vn  -> crm:3740   (mạng Docker photaihy_default)
```

| Thứ | Vị trí / giá trị |
|---|---|
| Gói cài | `tai-hy-member-0.13.0.tar.gz`, SHA256 `115f1b27f18f34885b9040f023ad13ac879fa773a9de388eceac3a107be7bc5b` |
| Mã CRM trên VPS | `/opt/tai-hy-member/tai-hy-member-0.13.0` |
| Cấu hình | `/etc/tai-hy-member/cau-hinh.json` (có khóa Zalo khi nối, **không đọc hay in ra**) |
| Tệp xác thực Zalo | `/etc/tai-hy-member/xac-thuc/` |
| Dữ liệu | `/var/lib/tai-hy-member` (có thông tin khách) |
| Khối Docker | `taihy-crm-crm-1`, ảnh `taihy-crm:0.13.0`, uid 10740, tối đa 512 MB |
| Web trên VPS | `/srv/photaihy`, lấy từ nhánh `main` của repo `pho-tai-hy-website` |
| VPS | Ubuntu 24.04, 4 GB RAM, ổ 40 GB, cùng IP với `photaihy.vn` |

Cấu hình sẽ điền đúng đoạn JSON của anh Tài: `moZaloThat` là `false`, mục `zalo` để trống.

## 3. Những chỗ làm khác hướng dẫn

Nên sửa lại trong bộ hướng dẫn cho bản sau:

1. **Caddyfile (bước 6).** Không dùng `cat … >> Caddyfile` trên VPS. File này nằm trong Git: sửa tại chỗ thì lần `git pull` sau bị chặn, và VPS chỉ có quyền đọc GitHub nên không đẩy ngược lên được. Cách làm: sửa trong repo, gộp vào `main`, `git pull` trên VPS.
2. **Tên bản ghi DNS (bước 1).** Bảng DNS của Vietnix trước đây đòi tên đầy đủ, nên nhập `thanhvien.photaihy.vn`, không phải `thanhvien`.
3. **Kiểm tra Caddyfile trước khi khởi động lại.** Thêm bước `caddy validate` và giữ một bản cũ, vì Caddy lỗi thì cả hai trang cùng sập.
4. **Google Drive (bước 9).** Hướng dẫn coi như đã có lịch sao lưu mỗi tối. Thực tế chưa có.

Không sửa dòng nào trong mã CRM hay bộ cài.

## 4. Kết quả diễn tập (22/12/2026)

Môi trường: một Docker riêng trên máy An, bộ cài và Caddyfile thật, web **giả**, chứng chỉ HTTPS **nội bộ**, hệ điều hành Alpine.

| Thử | Kết quả |
|---|---|
| Chưa có mạng `photaihy_default` | Bộ cài dừng, báo đúng lý do |
| Cài lần 1 | Tạo cấu hình mẫu, chỉ ra `tenMien` và `chuQuan` cần sửa |
| Cài lần 2 | "Bản 0.13.0 đang chạy"; healthcheck `healthy` |
| `caddy validate` | `Valid configuration` |
| `photaihy.vn` / `www` | 200 / 301 |
| `/rieng-tu`, `/ql`, `/nv` | 200; ba dòng chủ quán hiện đúng |
| `/demo/` | 404, đúng cho bản chạy thật |
| Cổng 3740 trên máy chủ | Không mở |
| Quyền | uid 10740; cấu hình 640; thư mục dữ liệu 700 |
| Bộ nhớ lúc rảnh | khoảng 35 MB |
| Đăng nhập `quanly` | Mật khẩu lần đầu 200, mật khẩu sai 401 |
| Chạy lại bộ cài cùng bản | Tự sao lưu trước, dữ liệu còn nguyên |
| Sao lưu, phục hồi, đặt lại mật khẩu | Chạy được đúng lệnh trong hướng dẫn |
| Dừng CRM | Web vẫn 200, trang con 502 |

**Chưa thử:** Ubuntu và VPS thật, chứng chỉ Let's Encrypt, web thật chạy cạnh CRM, nâng cấp từ bản có cấu trúc dữ liệu khác, Zalo thật, đăng ký và đổi quà trên điện thoại.

Repo web: `npm run lint` và `npm run build` đạt. Không đổi mã nguồn web.

## 5. Điểm cần biết

- **CRM chung mạng Docker với web.** Đã thử: từ CRM gọi thẳng được `web:3000`. Database của web (`db:5432`) cùng mạng này nên về mặt mạng cũng với tới được, chỉ mật khẩu chặn lại. Muốn tách hẳn thì cần một mạng riêng chỉ có Caddy và CRM. Đây là đề xuất, chưa ai duyệt.
- **"Giữ 14 bản" chỉ áp dụng cho bản tự động** (`tu-dong-…`). Bản sao lưu tay, bản tạo lúc nâng cấp và bản `truoc-phuc-hoi-…` không tự xóa, cần dọn tay khi nhiều.
- **Bộ cài trả mã thoát 0 cả khi cấu hình còn thiếu.** Phải đọc dòng chữ cuối, không dựa vào mã thoát.
- **Cấu hình sai khi CRM đang chạy** (đọc từ mã, chưa thử): CRM thoát với mã 78, nhưng Docker `unless-stopped` vẫn khởi động lại liên tục. Sửa cấu hình xong nên xem log.

## 6. Lệnh trên VPS

### Cài lần đầu (đang chờ An)

```bash
sha256sum /root/tai-hy-member-0.13.0.tar.gz      # phải trùng mã ở mục 2
mkdir -p /opt/tai-hy-member && tar -xzf /root/tai-hy-member-0.13.0.tar.gz -C /opt/tai-hy-member
cd /opt/tai-hy-member/tai-hy-member-0.13.0
docker network ls --filter name=photaihy         # phải có photaihy_default
bash may-chu/docker/cai-docker.sh                # lần 1: tạo cấu hình mẫu
nano /etc/tai-hy-member/cau-hinh.json            # dán đoạn JSON ở bước 4 của GUI_AN_CAI_CRM.md
bash may-chu/docker/cai-docker.sh                # lần 2: phải ra "Bản 0.13.0 đang chạy"
```

### Bật tên miền (sau khi CRM chạy, DNS đã ra đúng IP và `Caddyfile` đã vào `main`)

```bash
cd /srv/photaihy && git status --short           # phải trống
cp Caddyfile /root/Caddyfile.truoc-crm
git pull --ff-only
docker run --rm -e DOMAIN=photaihy.vn -v /srv/photaihy/Caddyfile:/etc/caddy/Caddyfile:ro caddy:2 caddy validate --config /etc/caddy/Caddyfile
docker compose -f compose.prod.yml restart caddy # chỉ chạy khi dòng trên báo "Valid configuration"
curl -sI https://photaihy.vn | head -1
curl -sI https://thanhvien.photaihy.vn/rieng-tu | head -1
```

Nếu web lỗi sau khi restart: `cp /root/Caddyfile.truoc-crm Caddyfile && docker compose -f compose.prod.yml restart caddy`.

### Vận hành

```bash
docker logs --tail 30 taihy-crm-crm-1                        # log
docker restart taihy-crm-crm-1                               # sau khi sửa cấu hình
docker exec taihy-crm-crm-1 node tools/sao-luu.mjs           # sao lưu ngay
```

Nâng cấp, quay về bản cũ, phục hồi, quên mật khẩu, gỡ CRM: theo `may-chu/HUONG_DAN_DOCKER.md` trong gói.

## 7. Việc còn lại, theo thứ tự

1. An làm nốt bước 1–8 ở mục 1.
2. **Sao lưu ra ngoài VPS** cho cả web và CRM. Cần: tài khoản Google của quán, công cụ chép, giờ chạy, và một lần phục hồi thử. Đến lúc đó, VPS hỏng là mất cả dữ liệu khách lẫn bản sao lưu. Nên xong **trước khi nhận khách thật**.
3. Anh Tài đổi mật khẩu quản lý, tạo tài khoản nhân viên trong tab **Nhân viên**.
4. Nối Zalo theo mục "Nối Zalo" trong `may-chu/HUONG_DAN.md`. Anh Tài tự dán khóa. `moZaloThat` chỉ đổi thành `true` khi sẵn sàng đón khách; trước đó không ai đăng ký được.
5. Làm "Danh sách kiểm trước ngày đăng link lên Facebook" ở cuối `may-chu/HUONG_DAN.md`.

## 8. Quy tắc cho AI làm tiếp

- Không yêu cầu, đọc hay in mật khẩu, khóa Zalo, `.env` của web, `cau-hinh.json`, `mat-khau-lan-dau.json`. Không dán chúng vào chat.
- Trong repo web, AI không tự vào VPS và không tự `git push`. An gõ lệnh trên VPS, AI hướng dẫn và kiểm tra từ bên ngoài.
- Trình bày kế hoạch và chờ duyệt trước khi sửa repo web.
- Không làm theo `may-chu/HUONG_DAN.md` để cài trên VPS này: bước 7 của file đó chép đè Caddyfile của web. File đó chỉ dùng cho phần Zalo và danh sách kiểm.
