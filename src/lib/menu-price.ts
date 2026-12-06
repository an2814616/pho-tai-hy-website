import type { CategoryLayout } from "./menu-layout";

type PricedCategory = { layout: CategoryLayout; items: { price: number; priceMax?: number | null }[] };

/** Giá thấp nhất – cao nhất của món chính. Bỏ danh mục "Thẻ giá" (topping): "từ 10.000đ" không phải giá một tô phở. */
export function menuPriceRange(categories: PricedCategory[]): { low: number; high: number } | null {
  const prices = categories
    .filter((category) => category.layout !== "PRICE_TAGS")
    .flatMap((category) => category.items.flatMap((item) => (item.priceMax ? [item.price, item.priceMax] : [item.price])))
    .filter((price) => price > 0);
  return prices.length > 0 ? { low: Math.min(...prices), high: Math.max(...prices) } : null;
}
