import { expect, test } from "@playwright/test";
import { expectNoHorizontalScroll, trackErrors } from "./helpers";

const PAGES = ["/", "/thuc-don", "/tin-tuc", "/gioi-thieu", "/lien-he", "/chinh-sach-quyen-rieng-tu"];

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

/** Giỏ hàng / theo dõi đơn theo công tắc "Nhận đặt món online" trong CMS: tắt → 404 và không nhắc đặt online. */
test("/gio-hang theo công tắc nhận đơn", async ({ page }) => {
  const response = await page.goto("/gio-hang");
  if (response?.status() === 200) {
    await expect(page.locator("h1")).toHaveCount(1);
    await expectNoHorizontalScroll(page);
    return;
  }
  expect(response?.status()).toBe(404);
  expect((await page.goto("/dat-hang/KHONGCO"))?.status()).toBe(404);
  await page.goto("/chinh-sach-quyen-rieng-tu");
  await expect(page.getByRole("heading", { name: /Khi anh chị đặt món/ })).toHaveCount(0);
  await expect(page.getByText(/Giỏ hàng \(tên món/)).toHaveCount(0);
});

test("link /hoi-dap cũ chuyển về Hỏi đáp trong trang Liên hệ", async ({ page }) => {
  await page.goto("/hoi-dap");
  await expect(page).toHaveURL(/\/lien-he#hoi-dap$/);
  await expect(page.getByRole("heading", { name: "Câu hỏi thường gặp" })).toBeVisible();
});
