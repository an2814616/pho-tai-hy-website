import { expect, type Page } from "@playwright/test";

/** Ghi lỗi console / lỗi trang trong lúc test; gọi `expectNoErrors()` ở cuối. */
export function trackErrors(page: Page) {
  const errors: string[] = [];
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  page.on("pageerror", (e) => errors.push(e.message));
  return { expectNoErrors: () => expect(errors, errors.join("\n")).toEqual([]) };
}

export async function expectNoHorizontalScroll(page: Page) {
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow, "trang bị tràn ngang").toBeLessThanOrEqual(0);
}

/**
 * Một món trong danh mục nhiều món (không ghi cứng tên – thực đơn đổi trong CMS). Tên lấy từ text node đầu của span tên.
 */
export async function sampleDish(page: Page) {
  const row = page.locator("ul:has(> li[data-dish] + li[data-dish]) > li[data-dish]").first();
  await expect(row).toBeVisible();
  const slug = (await row.getAttribute("data-dish"))!;
  const link = row.locator("a");
  // Hàng "tên ···· giá" là span ngoài; span tên nằm trong, text node đầu là tên (sau đó là nhãn Món của quán / Hết món).
  const name = ((await link.locator("span span").first().evaluate((el) => el.firstChild?.textContent)) ?? "").trim();
  return { slug, name, link };
}

/** Giờ Việt Nam cho đồng hồ giả lập, vd. `vnTime("03:00")`. */
export function vnTime(hhmm: string, date = "2026-11-21") {
  return new Date(`${date}T${hhmm}:00+07:00`);
}
