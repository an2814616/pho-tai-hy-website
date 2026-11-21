import { expect, test } from "@playwright/test";
import { expectNoHorizontalScroll, trackErrors } from "./helpers";

const PAGES = ["/", "/thuc-don", "/tin-tuc", "/gioi-thieu", "/lien-he", "/hoi-dap", "/gio-hang", "/chinh-sach-quyen-rieng-tu"];

for (const path of PAGES) {
  test(`${path}: tải được, một h1, không tràn ngang, không lỗi`, async ({ page }) => {
    const { expectNoErrors } = trackErrors(page);
    const response = await page.goto(path);
    expect(response?.status()).toBe(200);
    await expect(page.locator("h1")).toHaveCount(1);
    await expectNoHorizontalScroll(page);
    expectNoErrors();
  });
}

test("trang không tồn tại → 404 có nút xem thực đơn", async ({ page }) => {
  const response = await page.goto("/khong-co-trang-nay");
  expect(response?.status()).toBe(404);
  await expect(page.locator("main").getByRole("link", { name: "Xem thực đơn" })).toBeVisible();
});
