# Frontend & giao diện – Phở Tài Hy

> Cập nhật: 13/11/2026 (sau khi làm lại trang chủ theo hướng **"Đậm chất quán"**).
> Tài liệu mô tả giao diện **đang có trong code**. `WIREFRAMES.md` là phác thảo bố cục ban đầu (G1); chỗ nào khác nhau thì theo tài liệu này.
> Trạng thái dữ liệu, quy ước DAL / Suspense: xem `docs/HANDOFF.md` mục 4.

---

## 1. Tinh thần thiết kế

Website nhìn như **một quán phở có biển hiệu, tờ thực đơn in và tô phở thật**, không giống mẫu SaaS chung chung.

| Nguyên tắc | Cụ thể |
|---|---|
| Vật liệu | Nền **giấy kem hơi sần**, chữ **mực nâu đen**, nhấn **đỏ sơn mài / đỏ biển hiệu**, điểm **đồng thau** rất ít |
| Hình khối | Góc vuông nhẹ (`rounded-sm`) cho nút, nhãn, khối chữ; **thẻ nội dung (thẻ món…) bo vừa `rounded-lg` + bóng ấm** (`shadow-card`, mục 2.3) – hướng "ấm, có chiều sâu" anh Tài chọn 16/11/2026. Đường kẻ mảnh 1px, khung viền đôi kiểu thực đơn in |
| Không dùng | Gradient, emoji, bóng đổ **xám / đậm** (chỉ dùng 2 token bóng màu mực bên dưới), bo tròn lớn cho khối (nút tròn / tab dạng viên thuốc thì được), số liệu tiếp thị viết cứng ("10.000 khách hài lòng"…) |
| Hoạ tiết | Nét mảnh tự vẽ: **tô phở bốc khói, hoa hồi, nhánh húng quế**, đường phân cách hoa hồi; luôn mờ, chỉ để trang trí (`aria-hidden`) |
| Nội dung | Mọi chữ / ảnh / giờ / địa chỉ lấy từ CMS. Thiếu dữ liệu thì **ẩn khối** hoặc dùng bản thay thế có chủ đích, không để chỗ trống xấu |
| Ưu tiên | Di động trước (D5): Gọi · Zalo · Chỉ đường luôn trong tầm ngón cái |

---

## 2. Design token

### 2.1 Màu (`src/app/globals.css`, `@theme inline` → dùng được như class Tailwind)

| Token | Mã | Dùng cho |
|---|---|---|
| `paper` | `#f7f2ea` | Nền chính, chữ trên nền tối |
| `paper-deep` | `#efe6d8` | Nền khối xen kẽ (Câu chuyện), khung ảnh chờ |
| `ink` | `#1d1916` | Chữ chính; nền tối (Ghé quán, footer, lớp phủ ảnh) |
| `ink-soft` | `#5a524b` | Chữ phụ, mô tả |
| `line` | `#ddd2c2` | Đường kẻ, viền khung |
| `brand` | `#8e1f16` | Đỏ biển hiệu: nút chính, giá, dải TodayBand, logo chữ |
| `brand-dark` | `#6c160f` | Hover của nút đỏ |
| `brass` | `#a47439` | Nhãn nhỏ (eyebrow), hoạ tiết, Ornament |

Màu lẻ dùng trực tiếp (chưa thành token; chỉ trên nền tối/đỏ):

| Mã | Ở đâu |
|---|---|
| `#e9c99b` | Đồng thau sáng: eyebrow hero, icon trên dải đỏ, nhãn "Hôm nay" trong bảng giờ |
| `#9fd49a` | Chấm "Đang mở cửa" trên dải đỏ |
| `#b9d8b0` | Chữ "Đang mở cửa" trên nền mực (Visit, footer) |
| `#4f6b3a` | Nhánh húng quế (ở độ mờ 20%) |

`::selection` = nền `brand`, chữ `paper`.

### 2.2 Chữ (`src/app/fonts.ts`, `next/font/google`, tự host lúc build)

| Biến | Font | Class | Dùng cho |
|---|---|---|---|
| `--font-body` | **Be Vietnam Pro** 400/500/600/700 | `font-sans` (mặc định) | Thân bài, nút, nhãn |
| `--font-heading` | **Newsreader** 400/500/600 (+ italic) | `font-display` | Tiêu đề, tên món, logo chữ, đoạn dẫn câu chuyện |

Cả hai có subset `vietnamese`. **Build cần mạng** lần đầu để tải font.

Thang chữ hay dùng:

| Vai trò | Class |
|---|---|
| H1 hero | `font-display text-[2.75rem] md:text-7xl font-medium leading-[1.04] tracking-tight` |
| H1 trang con (`PageHeader`) / H2 khối | `font-display text-4xl md:text-5xl font-medium tracking-tight` |
| Tên món | `font-display text-2xl font-medium` |
| Eyebrow | `text-xs font-semibold uppercase tracking-[0.18em] text-brass` (hero: `tracking-[0.22em]`, màu `#e9c99b`) |
| Đoạn dẫn | `text-lg leading-relaxed text-ink-soft` |
| Số (giá, giờ) | luôn `tabular-nums` |

### 2.3 Kết cấu nền (CSS thuần, không file ảnh)

| Class | Biến CSS | Mô tả |
|---|---|---|
| `.paper-grain` | `--grain` | Nhiễu `feTurbulence` SVG nội tuyến, màu nâu độ mờ 9%: giấy hơi sần. Gắn trên `<body>` của **website công khai** (`PublicShell`) và khối Câu chuyện. **CMS không dùng** |
| `.pattern-anise` | `--anise` | Hoa hồi lặp lại ô 72px, nét kem mờ 11%. Dùng trên nền `brand` (TodayBand, hero khi chưa có ảnh) |

**Chiều sâu & chuyển động** (website công khai):

| Class | Định nghĩa | Dùng cho |
|---|---|---|
| `shadow-card` | `--shadow-card` trong `@theme`: bóng mực 2 lớp rất mềm | Thẻ món, khung thực đơn in, tab danh mục đang chọn, nút "+" |
| `shadow-lift` | `--shadow-lift` | Thẻ khi rê chuột (chỉ từ `md`, kèm `md:hover:-translate-y-0.5`) |
| `.reveal` | `@keyframes reveal-up` + `animation-timeline: view()` | Hiện dần + trượt 16px khi cuộn tới. CSS thuần; trình duyệt không hỗ trợ → hiện bình thường; tắt khi giảm chuyển động. Animation dùng `transform`, **không** dùng `translate`/`scale` để không đè utility hover/active của Tailwind 4 |
| `AniseField` (client, trong `TableSurface`) | `<canvas>` dính đỉnh màn hình trong mặt bàn | Hoa hồi trôi lơ lửng (12–30 bông theo diện tích, sprite vẽ sẵn, DPR ≤ 1.5): trôi + xoay chậm, lệch tầng khi cuộn, chạm nền (ngoài tờ giấy / nút) → sóng đẩy bông dạt ra + vòng mờ, chuột → bông dạt khỏi con trỏ. Dừng khi tab ẩn / mặt bàn ra khỏi màn hình. Chạy → class `anise-live` tắt nền hoa hồi tĩnh `--anise`; giảm chuyển động / tiết kiệm dữ liệu / không JS → nền tĩnh như cũ |
| `TapRipple` (client, trong `PublicShell`) + `[data-press]`, `.tap-ripple` | Bộ nghe `pointerdown` chung | Mọi `a[href]`, `button`, `summary`, `[role=button]` dạng khối: lún (`scale` 0.96; rộng > 260px → 0.985) + vòng loang màu chữ của nút từ chỗ chạm, vẽ trên lớp phủ `fixed` trùng khung + bo góc (không chèn vào nút). Bỏ qua link chữ `display: inline`, phần tử tắt, `data-no-press`, giảm chuyển động. Body tắt `-webkit-tap-highlight-color` |

Phản hồi khi chạm: thẻ có link phủ dùng `has-[a:active]:scale-[0.985]` (bấm nút "+" bên trong không làm lún cả thẻ); nút tròn `active:scale-90` kèm `transition-[…,scale]`.

### 2.4 Bố cục

- Khung nội dung: `mx-auto max-w-6xl px-4 md:px-6` (biến `container` trong `HomeView`).
- Khoảng đệm khối: `py-16 md:py-24`.
- Header dính `sticky top-0 h-16`; phần dính bên dưới (tab danh mục thực đơn) dùng `top-16` + class `below-header`, neo cuộn tới dùng `scroll-mt-36` + `anchor-below-header`.
- **Di động (< md): header tự ẩn khi cuộn xuống, hiện khi cuộn lên** (`ScrollHeader`, xem mục 4). Cờ `html[data-header="hidden"]` → CSS trong `globals.css`: header `translateY(-100%)`, `.below-header` trượt lên `top: 0`, `.anchor-below-header` giảm `scroll-margin-top`. Phần dính mới bên dưới header phải gắn `below-header`, không thì sẽ hở khoảng trống khi header ẩn.
- `body` chừa `pb-[calc(3.5rem+env(safe-area-inset-bottom))]` cho thanh hành động di động; `md:pb-0`.
- Breakpoint: `sm` 640 · `md` 768 (đổi sang bố cục desktop) · `lg` 1024 (lưới 3 cột).

---

## 3. Icon & hoạ tiết (`src/components/public/icons.tsx`)

Tự vẽ, không thư viện; màu theo `currentColor`; mặc định `aria-hidden` + `focusable="false"`.

| Nhóm | Thành phần | Ghi chú |
|---|---|---|
| Icon 24×24, nét 1.5 | `PhoneIcon`, `ChatIcon` (Zalo), `PinIcon`, `ClockIcon`, `ArrowRightIcon`, `MenuIcon`, `CloseIcon` | Mặc định 20px |
| Hoạ tiết 120×120, nét 1.25 | `BowlMotif` (tô phở + khói + đũa), `StarAniseMotif` (hoa hồi 8 cánh), `HerbMotif` (nhánh húng quế) | Đặt `absolute`, `pointer-events-none`, độ mờ 15–20%. Kích thước chỉnh bằng class `w-*`. `BowlMotif` thêm class `steam-rise` → khói bay nhẹ (chỉ opacity + transform, tắt khi `prefers-reduced-motion`) |
| Phân cách 160×16 | `Ornament` | Nét – chấm – hoa hồi nhỏ – chấm – nét; màu `text-brass` |

Quy tắc: hoạ tiết **không được đè lên chữ / link** (đặt ở mép, cho tràn ra ngoài khối bằng `overflow-hidden` của section).

---

## 4. Khung chung (`src/components/public/`)

| Thành phần | Mô tả |
|---|---|
| `PublicShell` | `<html lang>` + font + `<body class="paper-grain bg-paper text-ink">` → Header · `<main>` · Footer (Suspense) · MobileActionBar (Suspense). Dùng cho root layout `(vi)` và `(en)` |
| `SiteHeader` | Dính trên cùng, nền `paper/95` + blur, viền dưới `line`. Trái: logo chữ serif đỏ "Phở Tài Hy". Phải (desktop): menu chính (`mainNavItems()`), `VI / EN`, nút đỏ "Xem thực đơn". Di động: `VI / EN` + ☰ |
| `ScrollHeader` (client) | Bọc `<header>` của `SiteHeader`. Chỉ dưới md: ẩn khi cuộn xuống quá 10px liên tục, hiện khi cuộn lên quá 10px; luôn hiện trong 64px đầu trang, khi menu ☰ đang mở hoặc focus bàn phím nằm trong header; bỏ qua cú nhảy > 400px/khung hình (bấm neo, Home/End) và phần nảy của iOS. Tắt hiệu ứng trượt khi `prefers-reduced-motion` |
| `MobileNav` (client) | Ngăn thả xuống dưới header, nền mờ `ink/40`; đóng bằng Esc, bấm nền, chọn link. Link chữ serif `text-xl` |
| `LanguageSwitcher` (client) | `VI / EN`, chuyển sang **đúng trang tương ứng** (`counterpartPath`). Cần `<Suspense>` + `LanguageSwitcherFallback` |
| `MobileActionBar` | Chỉ di động, cố định đáy: **Gọi** (`tel:`) · **Zalo** (`zalo.me`, dùng `zaloPhone` nếu có) · **Chỉ đường** (Google Maps). Icon đỏ trên nền giấy |
| `SiteFooter` | Nền `ink`. 3 cột: tên quán + tagline + "Theo dõi quán" (MXH từ CMS) · địa chỉ / SĐT / giờ hôm nay + trạng thái · điều hướng. Dòng dưới: © + link Chính sách quyền riêng tư. Di động: khoảng đệm gọn hơn, **ẩn dòng giờ hôm nay** (hero trang chủ đã có trạng thái, trang Liên hệ có bảng giờ), điều hướng chia **3 cột** có kẻ trên (16/11/2026). Tên quán là **biển hiệu đỏ** như logo đầu trang; MXH là nút viên thuốc 44px viền `paper/20` |
| `PageHeader` | Đầu trang con: eyebrow + H1 serif + đoạn dẫn, kẻ `line` bên dưới |
| `MenuImage` | Dùng cho ảnh món, ảnh bìa bài, ảnh câu chuyện. `<img srcset sizes>` tỉ lệ 4:3 (ghi đè bằng class, vd. `aspect-[4/5]!`), `priority` → tải ngay (ảnh WebP 400/800/1600 từ `/media`); chưa có ảnh → khung `paper-deep` chữ nghiêng |
| `NotFoundContent` | Thẻ giấy trắng `shadow-card` (lề 16px trên điện thoại): tô phở bốc khói, "404" serif đỏ + 2 nút có bóng (Thực đơn / Trang chủ). Chỉ dùng khi trang gọi `notFound()`; đường dẫn lạ đi qua `global-not-found.tsx` – cùng kiểu: logo biển hiệu đỏ 44px ở thanh trên, thẻ trắng `shadow-card` có tô phở bốc khói, song ngữ, nút có bóng + nhún (16/11/2026) |
| `StructuredData` | JSON-LD (không hiển thị) |

Mọi component đọc DB đều có **bản Fallback** cùng kích thước để trang không nhảy bố cục khi stream.

---

## 5. Trang chủ `/` · `/en` (`src/components/public/home/HomeView.tsx`)

Thứ tự khối và nhịp nền: **ảnh tối → đỏ → kem → (kem, kẻ trên) → kem đậm → mực → footer mực**.

### 5.1 Hero (`<section data-hero="image|brand">`)
- **Có ảnh trang chủ** (CMS → Nội dung website): ảnh tràn viền `object-cover` (`sizes="100vw"`, `fetchPriority="high"`), phủ lớp mực **phẳng** `bg-ink/60` (`md:bg-ink/55`) để chữ kem đọc rõ. Không gradient.
- **Chưa có ảnh**: nền `brand` + `pattern-anise` + `BowlMotif` lớn mờ ở góc phải.
- **Di động**: phía trên tiêu đề có dòng trạng thái `HeroStatus` (trong Suspense, fallback giữ chỗ 2 dòng): chấm xanh/xám + câu từ `describeNextChange()` (`src/lib/hours.ts`), vd. "Đang mở · đến 22:00", "Đã đóng · mở lại 06:00 sáng mai", "Đã đóng · mở lại Thứ ba 06:00", "Tạm nghỉ" + địa chỉ. `nextChange()` tính theo giờ VN, xét khung qua nửa đêm và ngày đặc biệt trong 7 ngày tới. Desktop giữ dải TodayBand.
- Nội dung căn đáy (`min-h-[34rem] md:min-h-[38rem]`): eyebrow "PHỞ TÀI HY · TỪ NĂM {năm}" (không có năm → tagline) · H1 = tiêu đề trang chủ · đoạn mở đầu · nút **Xem thực đơn** (đỏ khi có ảnh, kem khi nền đỏ) + link gạch chân **Chỉ đường**.

### 5.2 TodayBand – dải đỏ biển hiệu
- Nền `brand` + `pattern-anise`. Hai mục `<dl>`: **Hôm nay** (giờ + chấm xanh/xám + Đang mở/Đã đóng cửa, theo giờ Asia/Ho_Chi_Minh, có xét ngày đặc biệt) và **Địa chỉ**.
- Desktop thêm 2 nút viền kem: SĐT (`tel:`) và Zalo. Di động bỏ 2 nút này vì đã có thanh hành động đáy.

### 5.3 Món nên thử (`SignatureDishes`)
- Lấy tối đa 6 món ★ Nổi bật. Không có món nào → ẩn khối.
- **≥ 3 món và món nào cũng có ảnh** → lưới ảnh 1/2/3 cột (ảnh 4:3, tên serif, giá đỏ, mô tả 2 dòng).
- Ngược lại → **thực đơn in**: khung viền đôi (`border line` + `p-1.5` + `border line`), `Ornament` ở giữa phía trên, mỗi món: tên serif · đường chấm · giá; mô tả bên dưới; 2 cột trên desktop.
- Hoạ tiết: hoa hồi (đồng thau 15%) tràn góc trên phải; nhánh húng (desktop) góc dưới trái.
- Cả dòng món bấm được (`after:absolute after:inset-0`) → trang chi tiết món.
- **16/11/2026 (ấm, có chiều sâu)**: mỗi món là thẻ trắng `rounded-lg shadow-card` + `.reveal` (điện thoại: ảnh 88px bo `rounded-md` bên trái; desktop lưới: ảnh trên, rê chuột nhấc thẻ + ảnh `scale-105`; desktop thực đơn in: bỏ nền/bóng thẻ, khung viền đôi nền trắng `shadow-card`). Điện thoại: link "Xem toàn bộ thực đơn" ở tiêu đề ẩn, thay bằng **nút đỏ rộng hết màn cao 48px ở cuối khối**.

### 5.4 Tin tức & khuyến mãi (`NewsHighlights`)
- Chỉ hiện khi có bài: khuyến mãi đang chạy trước, rồi tin mới, tối đa 3 thẻ `PostCard`. Từ 16/11/2026 `PostCard` (dùng chung `/tin-tuc`) là thẻ trắng `rounded-lg shadow-card` + `.reveal`, ảnh bìa sát mép trên (rê chuột phóng nhẹ), nội dung `p-5`; khuyến mãi (`tone="offer"`) có vạch đỏ 4px mép trên (`before:`).

### 5.5 Câu chuyện (`Story`)
- Nền `paper-deep` + `paper-grain`, nhánh húng xoay 90° góc trên phải.
- Có ảnh câu chuyện → ảnh 4:5 cột trái (5/12). Không có → vòng tròn kem viền đỏ nhạt chứa `BowlMotif` (chỉ desktop).
- Eyebrow "GIỚI THIỆU · TỪ NĂM …", H2, **đoạn đầu** in serif cỡ lớn, đoạn thứ hai chữ thường, link "Đọc câu chuyện của quán".
- 16/11/2026: ảnh câu chuyện là **tấm ảnh in** (viền trắng `p-2 md:p-3`, `shadow-lift`, từ `md` nghiêng `-rotate-2`); đoạn đầu là `<blockquote>` có dấu “ lớn màu `brass/55`. (Chưa chụp kiểm tra được kiểu ảnh in vì DB local chưa có ảnh câu chuyện.)

### 5.6 Ghé quán (`Visit`, `id="ghe-quan"`)
- Nền `ink`. Trái: `Ornament`, eyebrow, **địa chỉ làm tiêu đề H2**, SĐT, nút **Chỉ đường** (nền kem) + **Gọi** + **Zalo** (viền).
- Phải: bảng giờ Thứ hai → Chủ nhật, hôm nay in đậm + nhãn "HÔM NAY" (`aria-current="date"`), trạng thái mở/đóng, ghi chú giờ, tối đa 3 ngày nghỉ/đổi giờ sắp tới.
- 16/11/2026: bảng giờ nằm trong khung `bg-paper/[0.04] ring-1 ring-paper/10 rounded-lg`; **dòng hôm nay nền `brand`** bo 2 đầu (`border-separate border-spacing-y-1`); trạng thái là nhãn viên thuốc có chấm màu; nút Chỉ đường cao 48px + `shadow-card`.

### 5.7 Fallback
`HomeViewFallback`: khối mực cao bằng hero + dải đỏ cao 6rem.

---

## 6. Các trang khác

| Trang | Component | Điểm giao diện chính |
|---|---|---|
| `/thuc-don` · `/en/menu` | `MenuView` | **Làm lại 16/11/2026 (hướng "ấm, có chiều sâu")**: thẻ trắng `rounded-lg shadow-card ring-1 ring-ink/5` + `.reveal`; món ★ có vạch đồng thau trái (`before:w-1 before:bg-brass`); tiêu đề danh mục = tên serif · đường kẻ `bg-brass/40` · "n món" (`CategoryHeading`, chuỗi `dishOne`/`dishMany`); danh mục không ảnh nằm trong khung giấy viền đôi. Tab danh mục (`MenuCategoryNav`, client) dạng viên thuốc: danh mục có đầu đã qua vạch 35% màn hình được tô mực (`aria-current`) và tự trượt vào giữa thanh; đầu trang → không tô, thanh về đầu. Tab danh mục dính `top-16` (neo `#slug`). Danh mục có ảnh → thẻ (điện thoại 1 cột; từ `md` 2 cột **xếp liền kiểu `columns-2`** – thứ tự đọc theo cột, không để lỗ trống cạnh thẻ ảnh); danh mục chưa có ảnh nào → kiểu thực đơn in (tên · chấm · giá). Mỗi món là **một hàng: nội dung bên trái, nút "+" tròn 44px bên phải** (`AddToCartButton size="icon"`; đã có trong giỏ → bộ − n +). Thẻ: giá nằm dưới tên; món có ảnh trên điện thoại = **ảnh vuông 112px bên trái**, bo `rounded-md` (`MenuImage aspectClass="aspect-square md:aspect-[4/3]"`, `sizes` 112px → tải bản 400px), từ `md` ảnh 4:3 to phía trên. Nhãn **★ Nổi bật** / **Hết món** (`MenuItemBadges`); món hết → ảnh mờ, không có nút |
| `/gio-hang` · `/en/cart` | `CartPage` → `CartView` + `CheckoutForm` | Điện thoại: mỗi món 2 hàng [tên · đơn giá \| thành tiền] / [− n + \| 🗑 Bỏ]; từ `sm` một hàng. Giỏ trống: khung nét đứt + `BowlMotif` + nút "Xem thực đơn". **16/11/2026 (ấm, có chiều sâu)**: danh sách món là thẻ trắng `rounded-lg shadow-card`, dòng "Tiền món" là chân thẻ nền `paper-deep/50`; khung đặt món thẻ trắng (từ `lg` dính `top-24`), trạng thái mở/đóng là nhãn viên thuốc có chấm; ô nhập `rounded-md`, thẻ chọn cách nhận `rounded-lg` (đang chọn có bóng), khung tổng tiền `rounded-lg bg-paper-deep/60`, nút "Đặt món" cao 56px có bóng + nhún; giỏ trống là thẻ giấy trắng có tô phở bốc khói. Form chia **3 phần đánh số** (`FormStep`: Cách nhận món · Thông tin · Kiểm tra & đặt), chọn Mang về / Giao bằng thẻ lớn có icon (`Choice`), ô nhập `min-h-12`; máy chủ báo lỗi → cuộn + focus ô sai đầu tiên |
| `/dat-hang/[code]` · `/en/order/[code]` | `OrderConfirmation` | **16/11/2026**: khối trạng thái là thẻ trắng `shadow-lift` có vạch đỏ 4px mép trên (đơn huỷ: không vạch), thẻ "Chi tiết đơn" trắng `shadow-card`, ô thông tin `rounded-md bg-paper-deep/50`, nút Gọi/Zalo có bóng + nhún, bước hiện tại của tiến trình nền trắng có bóng. Khối trạng thái: mã đơn + nút "Chép mã" (`CopyCodeButton`), tiêu đề trạng thái serif, lời nhắn theo trạng thái, `OrderProgress` (Đã gửi → Đang nấu → Đang giao (chỉ đơn giao) → Hoàn tất; `aria-current="step"`, chữ ẩn "đã xong / đang ở bước này"). Đơn huỷ: không có tiến trình, khung lý do. Thẻ "Chi tiết đơn" gộp món + tiền; nút Gọi / Zalo rộng hết trên điện thoại. **Không hiện tên / SĐT / địa chỉ khách** |
| `/thuc-don/[slug]` · `/en/menu/[slug]` | `MenuItemDetail` | **Làm lại 16/11/2026 (ấm, có chiều sâu)**: nút "← Quay lại thực đơn" dạng viên thuốc 44px; ảnh lớn ưu tiên tải, `rounded-lg shadow-lift`, từ `md` dính `top-24`; chưa có ảnh → khung giấy thấp 144px có `BowlMotif` bốc khói. Thẻ thông tin trắng `shadow-card`: danh mục (link `/thuc-don#slug`, có gạch đồng thau), tên serif lớn, nhãn, giá serif 4xl, mô tả có kẻ trên, **nút đỏ "+ Thêm vào giỏ · giá" rộng hết thẻ, cao 48px** (`AddToCartButton size="full"`; đã có → bộ − n + rộng hết thẻ). Món hết: ảnh xám, giá xám, dòng báo `soldOutNote`, không có nút. **Món cùng loại** (`RelatedDishes`, ≤ 6 món cùng danh mục từ `getPublicMenu()` đã cache – không thêm truy vấn; ưu tiên còn bán + có ảnh → còn bán → hết): điện thoại vuốt ngang `snap-x` (thẻ rộng 44%), từ `md` lưới 3 cột; khung ảnh cao cố định `h-28 md:h-40` để món chưa có ảnh không thành ô trống lớn |
| `/tin-tuc` · `/en/news` | `NewsView`, `PostCard` | Khuyến mãi còn hạn ở trên (thẻ `offer`), tin mới bên dưới; ảnh bìa dùng `MenuImage` (4:3 – `WIREFRAMES.md` ghi 16:9 nhưng chưa làm) |
| `/tin-tuc/[slug]` · `/en/news/[slug]` | `PostDetail` | Nhãn, tiêu đề, ngày, ảnh bìa, nội dung văn bản thuần → các `<p>`; khuyến mãi hết hạn hiện "đã kết thúc". **16/11/2026**: nút "← Tất cả tin" viên thuốc (như trang món), ảnh bìa `rounded-lg shadow-lift`, ngày khuyến mãi là nhãn viên thuốc đỏ (hết hạn: xám), nút Xem thực đơn có bóng + nhún |
| `/gioi-thieu` · `/en/about` | `AboutView` | Ảnh câu chuyện 4:5 dính `md:top-24` bên trái, nội dung bên phải. **16/11/2026**: ảnh là **tấm ảnh in** như trang chủ (viền trắng, `shadow-lift`, từ `md` nghiêng `-rotate-2`); đoạn đầu là `<blockquote>` có dấu “ lớn màu đồng; khung "Ghé quán" thẻ trắng `shadow-card`, nhãn mở/đóng viên thuốc, nút có bóng + nhún |
| `/lien-he` · `/en/contact` | `ContactView` | **Làm lại 16/11/2026 (ấm, có chiều sâu)**: **3 nút Gọi / Zalo / Chỉ đường lên đầu** (điện thoại cao 64px, nằm trong màn hình đầu; `rounded-lg shadow-card`, nhún khi bấm). Thẻ trắng `shadow-card`: địa chỉ, SĐT (link `tel:` 44px), hôm nay + nhãn mở/đóng viên thuốc có chấm (`StatusPill`); icon trong vòng tròn `bg-paper-deep`. Khung giấy "Ghé quán" (`paper-grain`, `BowlMotif` mờ góc phải, nút đen "Mở bản đồ" → cùng link chỉ đường). Thẻ giờ tuần trắng: **dòng hôm nay nền `brand`** bo 2 đầu (như trang chủ), ngày nghỉ/đổi giờ sắp tới có nhãn ngày. **Không nhúng bản đồ** |
| `/hoi-dap` · `/en/faq` | `FaqView` | `<details>` (không cần JS), câu đầu mở sẵn. **16/11/2026**: mỗi câu là thẻ trắng `rounded-lg shadow-card`, đang mở → `shadow-lift` + viền đỏ nhạt; nút tròn 32px `+` xoay thành `×` nền đỏ; dòng câu hỏi cao ≥ 56px. Giờ tuần trong câu đầu: dòng hôm nay nền `brand`. Khung "Còn thắc mắc?" là khung giấy `paper-grain` có tô phở bốc khói, nút có bóng + nhún |
| `/chinh-sach-quyen-rieng-tu` · `/en/privacy-policy` | `PrivacyView` | Các phần đánh số (số trong vòng tròn `bg-paper-deep`, từ `sm` đoạn văn thụt theo tiêu đề); khối liên hệ đọc từ CMS là thẻ trắng `shadow-card`, link Gọi/Zalo vùng bấm 44px (16/11/2026). Chưa có mục lục |
| 404 | `NotFoundContent`, `global-not-found.tsx` | Xem mục 4 |

**Bổ sung đặt món 16/11/2026:** icon giỏ hàng hiện cả trên header điện thoại (khoảng cách `gap-1 sm:gap-2 md:gap-6`). Thanh dưới di động thêm ô **Giỏ hàng** (`MobileCartTab`, có số món, `aria-current` khi ở trang giỏ) khi đang nhận đơn → 4 ô đều nhau; tắt nhận đơn vẫn 3 ô. Trang Giỏ hàng có khối "Đơn của anh/chị" (`RecentOrders`: đơn gần đây + ô tra mã đơn). **Topping (ADR 0004):** món có tuỳ chọn → nút "+" mở `OptionSheet` (`<dialog>` modal; điện thoại trượt lên từ đáy, cao tối đa 88dvh, cuộn bên trong, chân cố định nút "Thêm vào giỏ · tổng" có chừa `safe-area-inset-bottom`; từ `sm` hộp giữa màn hình); mỗi lựa chọn là hàng cao ≥ 48px, giá "+15.000đ" bên phải, hết thì mờ + "Hết"; số trên nút "+" = tổng phần món đó trong giỏ. Giỏ hàng hiện "+ tên topping" dưới tên món; thẻ đơn CMS in topping đậm đỏ.

Các trang con dùng `PageHeader` và nền giấy chung. **Chỉ trang chủ** dùng hero tràn viền, dải đỏ, hoạ tiết lớn.

---

## 7. CMS (`/admin`)

Giao diện **công cụ làm việc** nhưng **cùng màu thương hiệu** với website (bước 17, 14/11/2026): nền kem nhạt, thẻ trắng, chữ nâu mực, nhấn đỏ sơn mài; **không** có `paper-grain` / hoạ tiết lớn. Form dùng `FormFields` (`TextField`…), ô vi/en đặt cạnh nhau.

- **Màu:** `body.cms` (`src/app/(admin)/layout.tsx`) định nghĩa lại bảng `stone-*` (kem → nâu mực) và `red-*` (đỏ sơn mài `#8e1f16` = `red-700`) trong `globals.css` → code CMS cứ dùng `stone-*` / `red-*` như Tailwind thường. Màu trạng thái giữ `amber` (mới / chờ), `orange` (đang nấu), `sky` (đang giao), `emerald` (xong / bật). Không dùng màu hex rời trong CMS.
- **Chữ:** `h1` trong CMS tự dùng font serif `font-display` (600).
- **Focus:** viền đỏ sơn mài 2px cho mọi phần tử khi dùng bàn phím.
- **Icon:** `src/components/admin/icons.tsx` – SVG nét mảnh tự vẽ (24×24, `currentColor`, `aria-hidden`), không thư viện, không emoji. Icon mới thêm vào file này.
- **Khung:** `(workspace)/layout.tsx` – header trắng, chữ ký serif "Phở Tài Hy · QUẢN TRỊ", nút chuông (`BellToggle`), tài khoản. `AdminNav`: desktop = hàng tab gạch chân đỏ + số đơn Mới; di động (< `md`) = thanh cố định dưới đáy *Đơn hàng · Thực đơn · Bài viết · Thêm* (các mục còn lại nằm trong menu "Thêm", theo quyền). Nội dung có `pb-28` trên di động để không bị thanh che.
- **Nút / ô nhập:** dùng `primaryButtonClass` / `secondaryButtonClass` / `smallLinkButtonClass` / `inputClass` trong `FormFields` – cao ≥ 44px (`min-h-11`), ô có vòng focus đỏ nhạt. Công tắc món: `FlagToggle` (`offTone="warning"` cho Hết món).
- **Đơn hàng:** thẻ đơn có vạch màu trạng thái ở mép trái + `StatusChip` (chấm màu + chữ); SĐT là nút gọi; nút chuyển trạng thái rộng hết thẻ trên di động; tab lọc có số đơn, cuộn ngang trên di động.
- **Tổng quan:** thẻ "Đơn online" đứng đầu (chờ nhận, đang làm, hoàn tất & doanh thu online hôm nay – theo ngày giờ VN, chỉ tính đơn Hoàn tất); tiêu đề thẻ serif.
- **Hỏi xác nhận:** **không dùng `window.alert` / `confirm` / `prompt`.** Dùng `ConfirmSubmitButton` (`src/components/admin/ConfirmDialog.tsx`) đặt trong `<form>`: `<dialog>` gốc (`showModal` – khoá nền, Esc đóng, bấm vùng tối đóng, focus mặc định ở **Huỷ**), điện thoại trượt lên từ đáy, từ `sm` ở giữa màn hình; `tone="danger"` (xoá, khoá) nút đỏ, `"primary"` nút mực. `message` dạng `Câu hỏi? Giải thích.` tự tách thành tiêu đề + giải thích. Đang dùng ở `DeleteForm`, `SurchargeButton`, `UserRow`.
- **Đăng nhập:** dải đỏ sơn mài + hoạ tiết hoa hồi (`pattern-anise`) phía trên, chữ ký serif, thẻ trắng nổi.

---

## 8. Truy cập (a11y) & hiệu năng

- Hoạ tiết / icon: `aria-hidden`; icon đứng cạnh chữ nên không cần nhãn riêng.
- Tương phản: chữ kem trên ảnh luôn có lớp mực ≥ 55%; chữ kem trên `brand` / `ink` đạt AA.
- Vùng chạm ≥ 44px cho nút chính và thanh hành động; bảng giờ dùng `<th scope="row">`, hôm nay `aria-current="date"`.
- Trạng thái mở/đóng **không chỉ dựa vào màu**: luôn có chữ "Đang mở cửa / Đã đóng cửa".
- Ảnh: WebP nhiều cỡ + `srcset/sizes`, có `width/height` → không nhảy bố cục; chỉ ảnh hero có `fetchPriority="high"`.
- Kết cấu nền là SVG nội tuyến vài trăm byte; không gọi font / bản đồ / script bên thứ ba khi khách xem.

---

## 9. Thêm / sửa giao diện – quy ước

1. Màu mới → thêm token trong `@theme inline` (`globals.css`), không rải mã hex mới.
2. Chuỗi cố định → `ui.vi` + `ui.en` (`src/lib/i18n.ts`), cùng key.
3. Khối đọc DB → nằm trong `<Suspense>` với Fallback cùng kích thước.
4. Hoạ tiết mới → thêm vào `icons.tsx` dùng `Motif`, nét mảnh, `currentColor`, đặt ở mép và không đè chữ.
5. Kiểm tra bằng ảnh chụp Chrome headless: desktop `--window-size=1440,…` và di động `500,…` (Chrome headless không nhỏ hơn 500px – **cần thử trên điện thoại thật 360–390px**). Ảnh chụp cố định chiều cao có thể làm `main` giãn ra thành khoảng trống trước footer: đó là do ảnh chụp, không phải lỗi giao diện.
6. Ảnh chụp tham khảo của lần làm lại 13/11/2026 (không commit): trang chủ desktop 1440px và di động 500px, có ảnh trang chủ thật.

## 10. Còn mở

- Logo ảnh (đang dùng chữ ký serif) – chờ chủ quán (Q2).
- Ảnh món thật → khi ≥ 3 món nổi bật có ảnh, "Món nên thử" tự chuyển sang lưới ảnh.
- Thử trên điện thoại thật 360–390px – **nhất là header tự ẩn/hiện khi vuốt** (Chrome headless không cuộn thử được; 14/11/2026 mới kiểm tra ảnh chụp tĩnh và mã nguồn).
- `establishedYear` đang là 2026 → hero hiện "Từ năm 2026"; cần chủ quán xác nhận năm thật.
