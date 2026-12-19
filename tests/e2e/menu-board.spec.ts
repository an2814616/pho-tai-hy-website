import { expect, test } from "@playwright/test";
import { expectNoHorizontalScroll } from "./helpers";

test.use({ javaScriptEnabled: false });

/** Trang Thực đơn phải đọc được hết khi không có JS (máy tìm kiếm, mạng yếu): mọi món hiện, có giá; chỉ để xem, không link. */
test("tờ menu: tắt JS vẫn thấy mọi món, món nào cũng có giá, không có link", async ({ page }) => {
  await page.goto("/thuc-don");
  const dishes = page.locator("li[data-dish]");
  const total = await dishes.count();
  expect(total).toBeGreaterThan(0);
  await expect(page.locator("li[data-dish]:visible")).toHaveCount(total);
  await expect(page.locator("li[data-dish] a")).toHaveCount(0);
  await expect(page.locator("li[data-dish] data[value]")).toHaveCount(total);
  await expect(page.locator("h1")).toHaveCount(1);
});

test.describe("có JS", () => {
  test.use({ javaScriptEnabled: true });

  test("không có nút đặt món, không tràn ngang", async ({ page }) => {
    await page.goto("/thuc-don");
    await expect(page.locator("main").getByRole("button", { name: /Thêm vào giỏ/ })).toHaveCount(0);
    await expectNoHorizontalScroll(page);
  });
});
