import { expect, test } from "@playwright/test";
import { firstDishWithPhoto, stripAccents, trackErrors } from "./helpers";

test("ô tìm món: gõ không dấu vẫn ra món, hết kết quả có nút gọi quán, xoá thì về đủ món", async ({ page }) => {
  const { expectNoErrors } = trackErrors(page);
  await page.goto("/thuc-don");
  const items = page.locator("li[data-search]");
  const total = await items.count();
  expect(total).toBeGreaterThan(0);

  // Gõ tên món không dấu, chữ thường: "Phở Tái Nạm" → "pho tai nam"
  const { name } = await firstDishWithPhoto(page);
  const search = page.locator('input[type="search"]');
  await search.fill(stripAccents(name).toLowerCase());
  await expect(page.locator("li[data-search]:visible").filter({ hasText: name }).first()).toBeVisible();
  expect(await page.locator("li[data-search]:visible").count()).toBeLessThanOrEqual(total);

  await search.fill("zzzqqq");
  await expect(page.locator("li[data-search]:visible")).toHaveCount(0);
  await expect(page.locator('[role="status"] a[href^="tel:"]')).toBeVisible();

  await search.fill("");
  await expect(page.locator("li[data-search]:visible")).toHaveCount(total);
  expectNoErrors();
});
