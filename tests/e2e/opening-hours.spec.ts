import { expect, test } from "@playwright/test";
import { vnTime } from "./helpers";

/**
 * Nút đổi theo giờ (đồng hồ giả lập trên trình duyệt). Giả định quán MỞ lúc 12:00 trưa và ĐÓNG lúc 03:00 sáng –
 * đổi giờ mở cửa trong CMS mà hai mốc này không còn đúng thì sửa ở đây.
 */
test("điện thoại: giờ mở → Gọi trước Zalo; tới giờ đóng → Đặt trước (Zalo) lên trước, không cần tải lại", async ({
  page,
  isMobile,
}) => {
  test.skip(!isMobile, "thanh đáy chỉ có trên điện thoại");
  const tabs = page.locator("nav.fixed a");

  await page.clock.install({ time: vnTime("12:00") });
  await page.goto("/thuc-don");
  await expect(tabs.nth(2)).toHaveText("Gọi");
  await expect(tabs.nth(3)).toHaveText("Zalo");

  await page.clock.setSystemTime(vnTime("03:00"));
  await page.clock.runFor(61_000);
  await expect(tabs.nth(2)).toHaveText("Đặt trước");
  await expect(tabs.nth(2)).toHaveAttribute("href", /zalo\.me/);
  await expect(tabs.nth(3)).toHaveText("Gọi");
});

test("máy tính: ở Thực đơn ngoài giờ, nút đỏ header là Nhắn Zalo đặt trước", async ({ page, isMobile }) => {
  test.skip(isMobile, "nút đỏ header chỉ có trên máy tính");
  const header = page.locator("header");

  await page.clock.install({ time: vnTime("03:00") });
  await page.goto("/thuc-don");
  await expect(header.getByRole("link", { name: "Nhắn Zalo đặt trước" })).toBeVisible();

  await page.clock.setSystemTime(vnTime("12:00"));
  await page.clock.runFor(61_000);
  await expect(header.getByRole("link", { name: "Gọi đặt món" })).toBeVisible();
});
