# Triển khai lên VPS (G5)

Một VPS chạy 3 container bằng Docker Compose (`compose.prod.yml`):

| Container | Việc |
|---|---|
| `db` | PostgreSQL 17. Dữ liệu ở volume `photaihy_pgdata`. Chỉ mở cổng `127.0.0.1:5432`, Internet không vào được |
| `web` | Next.js (`Dockerfile`, tầng `runner`), chạy bằng user `node`. Ảnh tải lên ở `/srv/photaihy/storage/media` trên máy chủ |
| `caddy` | Mở cổng 80/443, tự xin và gia hạn HTTPS (Let's Encrypt), chuyển `www` về tên miền chính, ghi IP khách vào `X-Forwarded-For` |

Lưu ý quan trọng:

- **Build đọc database thật**, vì trang công khai được dựng sẵn từ dữ liệu. Vì vậy phải **nạp dữ liệu trước lần build đầu**.
  Đổi nội dung trong CMS thì web tự làm mới, **không cần build lại**. Chỉ build lại khi có code mới hoặc khi đổi biến `NEXT_PUBLIC_*` / `DOMAIN`.
- Đã chạy thử trên Docker local ngày 24/11/2026:
  - Ảnh build được và chạy được: trang 200, 404 đúng, healthcheck `healthy`, có HSTS, chạy bằng user `node`.
  - `prisma migrate deploy` chạy được.
  - `compose.prod.yml` và `Caddyfile` hợp lệ.
  - **Chưa chạy trên VPS thật.**
- **Diễn tập toàn bộ ngày 04/12/2026** (code bước 44, `DOMAIN=photaihy.vn`, project Docker riêng, chỉ đổi cổng sang
  8080/8443 và dùng chứng chỉ nội bộ của Caddy): xoá 7 đơn thử → `backup.sh` → `restore.sh` vào database production
  mới (21/21 bảng khớp số dòng, 312/312 file ảnh, SHA256 OK) → `migrate deploy` (không có migration chờ) → build ảnh
  web **đọc chính bản khôi phục** → cả 3 container `healthy`. Qua HTTPS: 16 trang công khai 200, 404 đúng,
  `/gio-hang` 404 (đúng – đang tắt nhận đơn), `www` → 301 về tên miền chính, HSTS + CSP có, sitemap toàn
  `https://photaihy.vn` (không còn `localhost`), ảnh `/media/…` tải được, `/admin` → 307 về đăng nhập, sai mật khẩu
  → 401, origin lạ → 403. Điện thoại 390px: 9 trang không lỗi console, không tràn ngang, không ảnh vỡ.
- Log lúc build có `BetterAuthError: You are using the default secret` và `Base URL is not set`: **bình thường** –
  khoá và tên miền chỉ đưa vào lúc chạy (không nằm trong ảnh Docker). `prisma:warn … libssl` cũng vô hại.

## 0. Danh sách ngày lên web – photaihy.vn

Tick lần lượt. Chi tiết từng việc ở các mục bên dưới.

**Trước ngày lên (anh Tài):**

- [ ] Mua tên miền `photaihy.vn` (nhà đăng ký tên miền .vn ở Việt Nam, cần giấy tờ của chủ thể đăng ký).
- [ ] Thuê VPS: Ubuntu 24.04, ≥ 2 GB RAM, ≥ 25 GB, đặt ở Việt Nam hoặc Singapore.
- [ ] DNS: bản ghi `A` cho `@` và `www` → IP của VPS. Kiểm tra bằng `nslookup photaihy.vn` ra đúng IP **trước khi
      deploy** (Caddy cần DNS đúng mới xin được HTTPS).
- [ ] Chọn nơi lưu bản sao **ngoài VPS** (Google Drive, R2…) – `BACKUP.md`.
- [ ] Gộp nhánh `feat/public-layout-menu` vào `main` (VPS lấy code từ `main`).

**Trên VPS:**

- [ ] Cài Docker + tường lửa (mục 1.3).
- [ ] Deploy key + `git clone` (mục 1.4).
- [ ] `.env`: `DOMAIN=photaihy.vn` + 2 khoá ngẫu nhiên (mục 1.5).
- [ ] Chép bản sao từ máy dev lên rồi khôi phục (mục 2). Bản `backups/pth-20261204-100258` đã diễn tập khôi phục
      thành công; **sửa gì trong CMS ở máy dev sau ngày đó thì tạo bản sao mới** rồi chép bản mới.
- [ ] `bash scripts/deploy/deploy.sh` (mục 3) → in `200 {"status":"healthy"…}`.

**Sau khi lên:**

- [ ] Mở `https://photaihy.vn` trên điện thoại: trang chủ, thực đơn, một món, Gọi / Zalo / Chỉ đường, đăng nhập CMS.
- [ ] `https://www.photaihy.vn` chuyển về `https://photaihy.vn`.
- [ ] CMS → Cài đặt → Đặt hàng: "Nhận đặt món online" đang **tắt** (dữ liệu chuyển lên đã tắt sẵn).
- [ ] Cron sao lưu 3 giờ sáng + chép ra ngoài VPS (mục 4), rồi **diễn tập khôi phục một lần trên VPS**.
- [ ] Google Search Console (gửi `https://photaihy.vn/sitemap.xml`), link website trong Google Business Profile,
      UptimeRobot gọi `https://photaihy.vn/api/health`.
- [ ] Bổ sung dần trong CMS: ảnh cho 45/55 món, tên tiếng Anh cho 6 món.

## 1. Chuẩn bị (một lần)

1. **VPS**:
   - Ubuntu 24.04 LTS, **≥ 2 GB RAM** (build Next tốn khoảng 1,5 GB; máy 1 GB thì phải thêm swap 2 GB), ổ ≥ 25 GB.
   - Đặt ở Việt Nam hoặc Singapore cho gần khách.
2. **Tên miền**: tạo bản ghi DNS `A` cho `@` và `www`, trỏ về IP của VPS. Chờ khoảng 5–30 phút cho DNS cập nhật.
3. **Cài Docker** (đăng nhập VPS bằng SSH):

   ```bash
   sudo apt update && sudo apt -y upgrade
   curl -fsSL https://get.docker.com | sudo sh
   sudo usermod -aG docker $USER   # đăng xuất rồi đăng nhập lại
   sudo ufw allow OpenSSH && sudo ufw allow 80 && sudo ufw allow 443 && sudo ufw --force enable
   ```

   Docker mở cổng không đi qua ufw. Trong `compose.prod.yml` chỉ Caddy mở cổng ra ngoài, database chỉ mở ở `127.0.0.1`.

4. **Lấy code**:
   - Repo private → tạo deploy key: `ssh-keygen -t ed25519`, rồi dán khoá công khai vào GitHub → Settings → Deploy keys (chỉ đọc).

   ```bash
   sudo mkdir -p /srv/photaihy && sudo chown $USER /srv/photaihy
   git clone git@github.com:<tài-khoản>/<repo>.git /srv/photaihy
   cd /srv/photaihy
   ```

5. **File `.env`**:

   ```bash
   cp deploy/production.env.example .env && chmod 600 .env
   openssl rand -hex 32   # chạy 2 lần: một cho POSTGRES_PASSWORD, một cho BETTER_AUTH_SECRET
   nano .env              # điền DOMAIN, POSTGRES_PASSWORD, BETTER_AUTH_SECRET
   ```

## 2. Chuyển dữ liệu từ máy dev lên (lần đầu)

**Trên máy dev** (Git Bash, thư mục repo, Docker local đang chạy):

```bash
DATABASE_URL='postgresql://photaihy:dev_only_password@localhost:5432/photaihy_dev' \
PG_DUMP='docker exec -i photaihy_postgres pg_dump' \
  bash scripts/backup/backup.sh
scp -r backups/pth-<thời-điểm> <user>@<ip-vps>:/srv/photaihy/backups/
```

Bản sao chứa tài khoản CMS và nhật ký. Mật khẩu đăng nhập CMS trên web giống ở máy dev.

**Trên VPS**:

```bash
cd /srv/photaihy && set -a && . ./.env && set +a
docker compose -f compose.prod.yml up -d --wait db
RESTORE_DATABASE_URL="postgresql://photaihy:${POSTGRES_PASSWORD}@localhost:5432/photaihy" \
RESTORE_MEDIA_DIR=/srv/photaihy/storage/media \
PG_RESTORE='docker compose -f compose.prod.yml exec -T db pg_restore' \
  bash scripts/backup/restore.sh backups/pth-<thời-điểm>     # gõ KHOI PHUC để xác nhận
```

Không chuyển dữ liệu (web trống) thì bỏ qua bước này. Sau lần deploy đầu, tạo tài khoản admin bằng:

`docker compose -f compose.prod.yml run --rm tools npm run admin:create`

## 3. Triển khai / cập nhật

```bash
cd /srv/photaihy
git pull                          # lấy code mới (lần đầu bỏ qua)
bash scripts/deploy/deploy.sh
```

Script chạy lần lượt:

1. Bật database.
2. `prisma migrate deploy`.
3. Build web, đọc database qua `127.0.0.1`. Chuỗi kết nối truyền bằng build secret, không nằm trong ảnh Docker.
4. Thay container web, bật Caddy.
5. Gọi `/api/health`.

Web cũ vẫn chạy trong lúc build, chỉ gián đoạn vài giây.

**Trước khi cập nhật có migration**: chạy `backup.sh` một lần, xem mục 4.

## 4. Sao lưu hằng ngày

Chạy bằng cron (`crontab -e`) lúc 3 giờ sáng:

```cron
0 3 * * * cd /srv/photaihy && set -a && . ./.env && set +a && DATABASE_URL="postgresql://photaihy:${POSTGRES_PASSWORD}@localhost:5432/photaihy" PG_DUMP="docker compose -f compose.prod.yml exec -T db pg_dump" MEDIA_STORAGE_DIR=storage/media bash scripts/backup/backup.sh >> /srv/photaihy/backups/backup.log 2>&1
```

- **Bắt buộc chép bản sao ra ngoài VPS**, xem `BACKUP.md`. Nơi lưu (Google Drive, R2…) do chủ quán chọn.
- **Diễn tập khôi phục một lần trước khi mở web**, cũng theo `BACKUP.md`.

## 5. Sau khi lên

Kiểm tra:

- Mở `https://<tên miền>` trên điện thoại: thực đơn, chi tiết món, ảnh, nút Gọi / Zalo.
- Mở `https://www.<tên miền>`: phải chuyển về tên miền chính.

Việc trong CMS:

- Cài đặt → Đặt hàng: **bỏ tick "Nhận đặt món online"** (chế độ chỉ giới thiệu).
- Kiểm tra giờ mở cửa và thông tin quán.

Tìm kiếm và theo dõi:

- Google Search Console:
  - Thêm tên miền (xác minh bằng bản ghi DNS TXT).
  - Gửi `https://<tên miền>/sitemap.xml`.
- Google Business Profile: thêm link website.
- Báo sập: UptimeRobot (miễn phí) gọi `https://<tên miền>/api/health` mỗi 5 phút.

## Lệnh hay dùng

```bash
docker compose -f compose.prod.yml ps                 # trạng thái
docker compose -f compose.prod.yml logs -f web        # log web (lỗi máy chủ dạng JSON)
docker compose -f compose.prod.yml restart web        # khởi động lại web
```

## Chưa làm (khi bật lại nhận đơn)

- Đặt `advanced.ipAddress.trustedProxies` cho Better Auth.
- Job xoá dữ liệu khách > 90 ngày.
- Danh sách "Trước khi bật nhận đơn" trong HANDOFF.

## CRM thẻ thành viên – thanhvien.photaihy.vn (từ 22/12/2026)

CRM của anh Tài chạy trong khối Docker riêng (`taihy-crm`), không thuộc repo này. Repo này chỉ giữ khối
`thanhvien.{$DOMAIN}` ở cuối `Caddyfile`. Trạng thái, vận hành và việc còn lại: `docs/HANDOFF_CRM.md`.

- **Không sửa `Caddyfile` trực tiếp trên VPS** (`git pull` sau đó sẽ bị chặn). Sửa trong repo, gộp vào `main`, rồi trên VPS:

  ```bash
  cd /srv/photaihy && cp Caddyfile /root/Caddyfile.truoc-khi-sua && git pull --ff-only
  docker run --rm -e DOMAIN=photaihy.vn -v /srv/photaihy/Caddyfile:/etc/caddy/Caddyfile:ro caddy:2 caddy validate --config /etc/caddy/Caddyfile
  docker compose -f compose.prod.yml restart caddy   # chỉ chạy khi dòng trên báo "Valid configuration"
  ```

- `deploy.sh` không tự nạp `Caddyfile` mới khi container Caddy không đổi: phải `restart caddy` như trên.
- Caddy lỗi sau khi sửa: `cp /root/Caddyfile.truoc-khi-sua Caddyfile` rồi `restart caddy`. Sửa xong trong repo thì
  `git checkout -- Caddyfile` trước khi `git pull` lại.
- `docker compose -f compose.prod.yml down` báo không xoá được mạng `photaihy_default`: vô hại, CRM đang dùng mạng này.
