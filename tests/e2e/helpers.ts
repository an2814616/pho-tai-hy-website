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

/** Món đầu tiên có ảnh trên trang Thực đơn (không ghi cứng tên món – thực đơn đổi trong CMS). */
export async function firstDishWithPhoto(page: Page) {
  const card = page.locator("li:has([data-dish-photo])").first();
  await expect(card).toBeVisible();
  const slug = await card.locator("[data-dish-photo]").getAttribute("data-dish-photo");
  const name = (await card.locator("h3 a").innerText()).trim();
  return { card, slug: slug!, name, link: card.locator("h3 a") };
}

/** Bỏ dấu tiếng Việt ("Phở" → "Pho") – giống cách ô tìm món so khớp. */
export function stripAccents(value: string) {
  return value.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/g, "d").replace(/Đ/g, "D");
}

/** Giờ Việt Nam cho đồng hồ giả lập, vd. `vnTime("03:00")`. */
export function vnTime(hhmm: string, date = "2026-11-21") {
  return new Date(`${date}T${hhmm}:00+07:00`);
}
