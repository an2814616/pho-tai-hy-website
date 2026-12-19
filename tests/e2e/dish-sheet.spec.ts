import { expect, test, type Page } from "@playwright/test";
import { sampleDish, trackErrors } from "./helpers";

const openSheet = (page: Page) => page.locator("dialog.dish-sheet[open]");
/** Tiêu đề món đang hiện trong bảng (đổi món thì Next giữ món trước ở dạng ẩn trong bảng để Back hiện lại). */
const sheetTitle = (page: Page) => openSheet(page).locator("h1:visible");

/** Tờ Thực đơn không còn link món → mở trang một món rồi bấm "Món cùng loại" để bảng trượt lên. */
async function openRelated(page: Page) {
  await page.goto("/thuc-don");
  const { slug } = await sampleDish(page);
  await page.goto(`/thuc-don/${slug}`);
  const related = page.locator('section[aria-labelledby="related-dishes"] h3 a').first();
  await expect(related).toBeVisible();
  const name = (await related.innerText()).trim();
  await related.click();
  await expect(sheetTitle(page)).toHaveText(name);
  await expect(openSheet(page)).toHaveCount(1);
  return { slug, name };
}

test.describe("chi tiết món dạng bảng trượt", () => {
  test("bấm món → bảng mở, × đóng → về đúng trang trước", async ({ page }) => {
    const { expectNoErrors } = trackErrors(page);
    const { slug, name } = await openRelated(page);
    await expect(page).toHaveTitle(new RegExp(name));
    await openSheet(page).getByRole("button", { name: "Đóng" }).first().click();
    await expect(page).toHaveURL(new RegExp(`/thuc-don/${slug}$`));
    await expect(openSheet(page)).toHaveCount(0);
    expectNoErrors();
  });

  test("nút Back của trình duyệt đóng bảng", async ({ page }) => {
    const { slug } = await openRelated(page);
    await page.goBack();
    await expect(page).toHaveURL(new RegExp(`/thuc-don/${slug}$`));
    await expect(openSheet(page)).toHaveCount(0);
  });

  test("Esc đóng bảng (máy tính)", async ({ page, isMobile }) => {
    test.skip(isMobile, "chỉ máy tính có phím Esc");
    const { slug } = await openRelated(page);
    await page.keyboard.press("Escape");
    await expect(page).toHaveURL(new RegExp(`/thuc-don/${slug}$`));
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
