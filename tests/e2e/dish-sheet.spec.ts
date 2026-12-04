import { expect, test, type Page } from "@playwright/test";
import { sampleDish, trackErrors } from "./helpers";

const openSheet = (page: Page) => page.locator("dialog.dish-sheet[open]");
/** Tiêu đề món đang hiện trong bảng (đổi món thì Next giữ món trước ở dạng ẩn trong bảng để Back hiện lại). */
const sheetTitle = (page: Page) => openSheet(page).locator("h1:visible");

test.describe("chi tiết món dạng bảng trượt", () => {
  test("bấm món → bảng mở, link đổi; × đóng → về đúng chỗ", async ({ page }) => {
    const { expectNoErrors } = trackErrors(page);
    await page.goto("/thuc-don");
    const { slug, name, link } = await sampleDish(page);
    // Đưa dòng món vào giữa màn hình: nằm dưới thanh đáy thì Playwright tự cuộn lúc bấm, số đo bên dưới sẽ sai.
    await link.evaluate((el) => el.scrollIntoView({ block: "center", behavior: "instant" }));
    const scrollBefore = await page.evaluate(() => Math.round(window.scrollY));

    await link.click();
    await expect(page).toHaveURL(new RegExp(`/thuc-don/${slug}$`));
    await expect(sheetTitle(page)).toHaveText(name);
    await expect(openSheet(page)).toHaveCount(1);
    await expect(page).toHaveTitle(new RegExp(name));

    await openSheet(page).getByRole("button", { name: "Đóng" }).first().click();
    await expect(page).toHaveURL(/\/thuc-don$/);
    await expect(openSheet(page)).toHaveCount(0);
    expect(await page.evaluate(() => Math.round(window.scrollY))).toBe(scrollBefore);
    expectNoErrors();
  });

  test("nút Back của trình duyệt đóng bảng", async ({ page }) => {
    await page.goto("/thuc-don");
    const { link } = await sampleDish(page);
    await link.click();
    await expect(openSheet(page)).toHaveCount(1);
    await page.goBack();
    await expect(page).toHaveURL(/\/thuc-don$/);
    await expect(openSheet(page)).toHaveCount(0);
  });

  test("món cùng loại thay món ngay trong bảng, × vẫn về thực đơn", async ({ page }) => {
    await page.goto("/thuc-don");
    const { link } = await sampleDish(page);
    await link.click();
    await expect(sheetTitle(page)).toBeVisible();
    const related = openSheet(page).locator('section[aria-labelledby="related-dishes"] h3 a').first();
    test.skip((await related.count()) === 0, "danh mục chỉ có một món");
    const relatedName = (await related.innerText()).trim();
    await related.click();
    await expect(sheetTitle(page)).toHaveText(relatedName);
    await expect(openSheet(page)).toHaveCount(1);
    await openSheet(page).getByRole("button", { name: "Đóng" }).first().click();
    await expect(page).toHaveURL(/\/thuc-don$/);
    await expect(openSheet(page)).toHaveCount(0);
  });

  test("Esc đóng bảng (máy tính)", async ({ page, isMobile }) => {
    test.skip(isMobile, "chỉ máy tính có phím Esc");
    await page.goto("/thuc-don");
    const { link } = await sampleDish(page);
    await link.click();
    await expect(sheetTitle(page)).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(page).toHaveURL(/\/thuc-don$/);
    await expect(openSheet(page)).toHaveCount(0);
  });

  test("mở thẳng link món → trang chi tiết đầy đủ, không có bảng", async ({ page }) => {
    await page.goto("/thuc-don");
    const { slug, name } = await sampleDish(page);
    await page.goto(`/thuc-don/${slug}`);
    await expect(page.locator("h1")).toHaveText(name);
    await expect(openSheet(page)).toHaveCount(0);
    await expect(page.getByRole("link", { name: /Quay lại thực đơn/ })).toBeVisible();
  });
});
