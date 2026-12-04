import { defineConfig, devices } from "@playwright/test";

/**
 * Kiểm thử trên trình duyệt (`npm run test:e2e`). Chạy trên bản build: `npm run build` trước.
 * - Dùng Chrome đã cài trên máy (`channel: "chrome"`) → không phải tải trình duyệt riêng.
 * - Cổng 3123 (không đụng `npm run dev` ở 3000). Đang có server ở 3123 thì dùng luôn.
 * - CHỈ ĐỌC database local: không gửi đơn, không sửa CMS (DB local chứa dữ liệu thật của quán).
 */
const PORT = 3123;

export default defineConfig({
  testDir: "tests/e2e",
  // Một luồng: server + nhiều Chrome cùng tải thực đơn nhiều ảnh trên máy dev → quá tải, bài thử chập chờn.
  fullyParallel: false,
  workers: 1,
  retries: 0,
  reporter: [["list"]],
  timeout: 45_000,
  // Mỗi lần mở món là một lần máy chủ render → cho rộng hơn 5 giây mặc định.
  expect: { timeout: 10_000 },
  use: {
    baseURL: `http://localhost:${PORT}`,
    channel: "chrome",
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },
  projects: [
    // Khách chủ yếu dùng điện thoại (~90%) → 360px là cỡ chính.
    {
      name: "mobile-360",
      use: { ...devices["Pixel 5"], viewport: { width: 360, height: 760 }, channel: "chrome" },
    },
    {
      name: "desktop",
      use: { ...devices["Desktop Chrome"], viewport: { width: 1366, height: 800 }, channel: "chrome" },
    },
  ],
  webServer: {
    command: `npx next start -p ${PORT}`,
    port: PORT,
    reuseExistingServer: true,
    timeout: 60_000,
  },
});
