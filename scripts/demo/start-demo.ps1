# Chạy bản demo qua ngrok để thử trên điện thoại / gửi chủ quán xem.
# Bấm đúp start-demo.cmd (hoặc: powershell -ExecutionPolicy Bypass -File scripts\demo\start-demo.ps1).
#
# Các bước: Docker DB -> build bản staging (chặn Google, trỏ về link ngrok) -> ngrok (cửa sổ riêng)
#           -> next start cổng 3000 (cửa sổ này). Ctrl+C hoặc đóng cửa sổ này = tắt demo (tắt cả ngrok).
# Token ngrok KHÔNG nằm ở đây: lưu 1 lần bằng `ngrok config add-authtoken <token>`.
# Không đọc / sửa .env: biến môi trường demo chỉ đặt cho tiến trình này.

param(
  [string]$NgrokUrl = "https://giovanny-semicathartic-domonique.ngrok-free.dev",
  [int]$Port = 3000,
  [switch]$SkipBuild
)

$ErrorActionPreference = "Stop"
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8
$root = Resolve-Path (Join-Path $PSScriptRoot "..\..")
Set-Location $root

function Step($text) { Write-Host "`n==> $text" -ForegroundColor Cyan }
function Fail($text) { Write-Host "`nLOI: $text" -ForegroundColor Red; exit 1 }

# Node thật nằm ở Program Files (máy này có shim `node` hỏng trong AppData\Roaming\npm).
$nodeDir = "C:\Program Files\nodejs"
if (Test-Path $nodeDir) { $env:Path = "$nodeDir;$env:Path" }

Step "Kiểm tra công cụ"
foreach ($cmd in "node", "npm", "docker", "ngrok") {
  if (-not (Get-Command $cmd -ErrorAction SilentlyContinue)) { Fail "Không tìm thấy '$cmd'. Cài đặt rồi chạy lại." }
}
if (Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue) {
  Fail "Cổng $Port đang bận (có thể npm run dev hoặc bản demo cũ đang chạy). Tắt nó rồi chạy lại."
}
if (Get-Process ngrok -ErrorAction SilentlyContinue) {
  Fail "ngrok đang chạy ở cửa sổ khác. Đóng cửa sổ đó rồi chạy lại."
}

Step "Bật database (Docker)"
docker info *> $null
if ($LASTEXITCODE -ne 0) { Fail "Docker chưa chạy. Mở Docker Desktop, đợi biểu tượng cá voi đứng yên rồi chạy lại." }
docker compose up -d
if ($LASTEXITCODE -ne 0) { Fail "docker compose up thất bại." }
$ready = $false
for ($i = 0; $i -lt 30; $i++) {
  docker exec photaihy_postgres pg_isready -U photaihy -d photaihy_dev *> $null
  if ($LASTEXITCODE -eq 0) { $ready = $true; break }
  Start-Sleep -Seconds 1
}
if (-not $ready) { Fail "Database chưa sẵn sàng sau 30 giây." }
Write-Host "Database OK (cổng 5433)."

# Chỉ áp cho tiến trình này; Next không ghi đè biến đã có bằng giá trị trong .env.
$env:SITE_ENV = "staging"
$env:NEXT_PUBLIC_APP_URL = $NgrokUrl
$env:BETTER_AUTH_URL = $NgrokUrl

if ($SkipBuild) {
  Step "Bỏ qua build (-SkipBuild) - dùng bản build có sẵn"
} else {
  Step "Build bản demo (1-2 phút)"
  npm run build
  if ($LASTEXITCODE -ne 0) { Fail "Build lỗi - xem thông báo phía trên." }
}

Step "Mở ngrok (cửa sổ riêng - đừng đóng)"
$ngrok = Start-Process ngrok -ArgumentList "http", $Port, "--url", $NgrokUrl -PassThru

Write-Host ""
Write-Host "  Link demo:  $NgrokUrl" -ForegroundColor Green
Write-Host "  CMS:        $NgrokUrl/admin/login" -ForegroundColor Green
Write-Host "  Tắt demo:   Ctrl+C trong cửa sổ này (ngrok tự tắt theo)." -ForegroundColor Yellow
Write-Host "  Nhận đơn đang bật/tắt theo CMS - đơn gửi qua link này là đơn THẬT." -ForegroundColor Yellow

Step "Chạy web cổng $Port"
try {
  npx next start -p $Port
} finally {
  if ($ngrok -and -not $ngrok.HasExited) { Stop-Process -Id $ngrok.Id -Force -ErrorAction SilentlyContinue }
  Write-Host "`nĐã tắt demo. Trước khi dùng 'npm run start' bản thường, chạy lại 'npm run build'." -ForegroundColor Yellow
}
