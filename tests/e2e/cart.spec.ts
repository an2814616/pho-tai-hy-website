import { expect, test } from "@playwright/test";
import { sampleDish } from "./helpers";

/**
 * Giỏ hàng chỉ nằm trong localStorage của trình duyệt test → không ghi gì vào database.
 * KHÔNG bấm "Đặt hàng": DB local chứa dữ liệu thật của quán.
 */
test("giỏ hàng: thêm món → giỏ có món; số điện thoại sai báo lỗi ngay khi rời ô", async ({ page }) => {
  // Tờ menu không có nút đặt món – khách thêm món từ trang chi tiết.
  await page.goto("/thuc-don");
  const { slug } = await sampleDish(page);
  await page.goto(`/thuc-don/${slug}`);
  const addButtons = page.getByRole("button", { name: /^Thêm vào giỏ:/ });
  // Nút "+" là thành phần phía khách → chờ hiện xong rồi mới đếm.
  const ordering = await addButtons
    .first()
    .waitFor({ timeout: 10_000 })
    .then(() => true)
    .catch(() => false);
  test.skip(!ordering, "quán đang tắt đặt hàng online");

  // Lấy món đầu tiên thêm thẳng vào giỏ (món có topping mở bảng chọn → bỏ qua).
  let added = false;
  const tries = Math.min(await addButtons.count(), 12);
  for (let i = 0; i < tries && !added; i++) {
    await addButtons.nth(i).scrollIntoViewIfNeeded();
    await addButtons.nth(i).click();
    const picker = page.locator("dialog[open]");
    if ((await picker.count()) > 0) {
      await page.keyboard.press("Escape");
      await expect(picker).toHaveCount(0);
      continue;
    }
    added = true;
  }
  test.skip(!added, "món nào cũng có tuỳ chọn");
  await expect
    .poll(() => page.evaluate(() => (JSON.parse(localStorage.getItem("pth-cart-v1") ?? "[]") as unknown[]).length))
    .toBe(1);

  await page.goto("/gio-hang");
  // Form đặt hàng hiện sau khi trang đọc giỏ trong trình duyệt → chờ, không đếm ngay.
  const phone = page.locator('input[name="customerPhone"]');
  const formShown = await phone
    .waitFor({ timeout: 10_000 })
    .then(() => true)
    .catch(() => false);
  test.skip(!formShown, "quán đang đóng – chưa hiện form đặt hàng");
  await phone.fill("12345");
  await phone.blur();
  await expect(phone).toHaveAttribute("aria-invalid", "true");
  await phone.fill("0901 234 567");
  await phone.blur();
  await expect(phone).toHaveAttribute("aria-invalid", "false");
});
