# Chạy bản demo qua ngrok để thử trên điện thoại / gửi chủ quán xem.
# Bấm đúp start-demo.cmd (hoặc: powershell -ExecutionPolicy Bypass -File scripts\demo\start-demo.ps1).
#
# Các bước: Docker DB -> build bản staging (chặn Google, trỏ về link ngrok) -> web cổng 3000 + ngrok
#           (cùng cửa sổ này) -> chờ tới khi link công khai trả lời được mới báo "đã sống".
# Tắt demo: Ctrl+C hoặc đóng cửa sổ này (web và ngrok cùng tắt).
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

# Trả về $true khi URL trả HTTP 200 (header bỏ qua trang cảnh báo của ngrok).
function Test-Up($url) {
  try {
    $r = Invoke-WebRequest -Uri $url -UseBasicParsing -TimeoutSec 5 -Headers @{ "ngrok-skip-browser-warning" = "1" }
    return $r.StatusCode -eq 200
  } catch { return $false }
}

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

$web = $null
$ngrok = $null
$ngrokLog = Join-Path $env:TEMP "photaihy-ngrok.log"
try {
  Step "Chạy web cổng $Port"
  $nextBin = Join-Path $root "node_modules\next\dist\bin\next"
  $web = Start-Process node -ArgumentList "`"$nextBin`"", "start", "-p", $Port -NoNewWindow -PassThru
  $localOk = $false
  for ($i = 0; $i -lt 60; $i++) {
    if ($web.HasExited) { Fail "Web dừng ngay khi khởi động - xem thông báo phía trên." }
    if (Test-Up "http://localhost:$Port/api/health") { $localOk = $true; break }
    Start-Sleep -Seconds 1
  }
  if (-not $localOk) { Fail "Web chưa chạy được sau 60 giây." }
  Write-Host "Web OK tại http://localhost:$Port"

  Step "Mở ngrok và chờ link sống"
  $ngrok = Start-Process ngrok -ArgumentList "http", $Port, "--url", $NgrokUrl, "--log", "`"$ngrokLog`"" `
    -NoNewWindow -PassThru -RedirectStandardOutput (Join-Path $env:TEMP "photaihy-ngrok.out")
  $publicOk = $false
  for ($i = 0; $i -lt 60; $i++) {
    if ($ngrok.HasExited) {
      Write-Host "ngrok dừng. Vài dòng cuối nhật ký ($ngrokLog):" -ForegroundColor Red
      if (Test-Path $ngrokLog) { Get-Content $ngrokLog -Tail 5 }
      Fail "Không mở được ngrok (sai token? link đang được dùng ở máy khác?)."
    }
    if (Test-Up "$NgrokUrl/api/health") { $publicOk = $true; break }
    Start-Sleep -Seconds 1
  }
  if (-not $publicOk) { Fail "Link ngrok chưa trả lời sau 60 giây. Kiểm tra mạng rồi chạy lại." }

  Write-Host ""
  Write-Host "  ================= DEMO ĐÃ SỐNG =================" -ForegroundColor Green
  Write-Host "  Link demo:  $NgrokUrl" -ForegroundColor Green
  Write-Host "  CMS:        $NgrokUrl/admin/login" -ForegroundColor Green
  Write-Host "  Tắt demo:   Ctrl+C hoặc đóng cửa sổ này." -ForegroundColor Yellow
  Write-Host "  Nhận đơn bật/tắt theo CMS - đơn gửi qua link này là đơn THẬT." -ForegroundColor Yellow
  Write-Host ""

  $web.WaitForExit()
} finally {
  foreach ($p in $ngrok, $web) {
    if ($p -and -not $p.HasExited) { taskkill /PID $p.Id /T /F *> $null }
  }
  Write-Host "`nĐã tắt demo. Trước khi dùng 'npm run start' bản thường, chạy lại 'npm run build'." -ForegroundColor Yellow
}
