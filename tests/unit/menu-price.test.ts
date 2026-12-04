import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { menuPriceRange } from "../../src/lib/menu-price";

describe("menuPriceRange", () => {
  it("bỏ danh mục Thẻ giá (topping)", () => {
    const range = menuPriceRange([
      { layout: "AUTO", items: [{ price: 35000 }, { price: 90000 }] },
      { layout: "PRICE_TAGS", items: [{ price: 10000 }] },
    ]);
    assert.deepEqual(range, { low: 35000, high: 90000 });
  });

  it("không có món chính → null", () => {
    assert.equal(menuPriceRange([]), null);
    assert.equal(menuPriceRange([{ layout: "PRICE_TAGS", items: [{ price: 10000 }] }]), null);
  });
});
