import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  addOnName,
  combinations,
  GUIDE_MEATS,
  isAddOn,
  meatGuidePrices,
  menuSheet,
  sheetPrice,
  type CategoryLayout,
} from "../../src/lib/menu-layout";

const category = (nameVi: string, layout: CategoryLayout = "AUTO") => ({ nameVi, layout });
const names = (list: { nameVi: string }[]) => list.map((c) => c.nameVi);

describe("tờ menu", () => {
  it("khung riêng · cột Món gọi thêm · dải nước uống, giữ thứ tự CMS", () => {
    const sheet = menuSheet([
      category("Phở truyền thống"),
      category("Topping thêm", "PRICE_TAGS"),
      category("Phở cao cấp", "SHOWCASE"),
      category("Súp & ăn kèm", "LIST"),
      category("Nước uống", "CARDS"),
      category("Món thêm khác"),
    ]);
    assert.deepEqual(names(sheet.boxes), ["Phở truyền thống", "Phở cao cấp"]);
    assert.deepEqual(names(sheet.extras), ["Topping thêm", "Súp & ăn kèm", "Món thêm khác"]);
    assert.deepEqual(names(sheet.drinks), ["Nước uống"]);
    assert.deepEqual(menuSheet([]), { boxes: [], extras: [], drinks: [] });
  });

  it("giá kiểu tờ menu (đơn vị 1.000đ)", () => {
    assert.equal(sheetPrice(55000), "55");
    assert.equal(sheetPrice(12500), "12,5");
    assert.equal(sheetPrice(55000, 65000), "55–65");
  });

  it("món gọi kèm: nhận ra chữ “thêm” ở đầu / cuối tên và bỏ nó đi", () => {
    assert.equal(isAddOn("Thêm Tái"), true);
    assert.equal(isAddOn("Bánh phở thêm"), true);
    assert.equal(isAddOn("Súp hàu"), false);
    assert.equal(addOnName("Thêm Tái"), "Tái");
    assert.equal(addOnName("Bánh phở thêm"), "Bánh phở");
  });

  it("gợi ý chọn thịt: 10 cặp, 10 bộ ba, giá lấy theo tên món", () => {
    assert.equal(combinations(GUIDE_MEATS, 2).length, 10);
    assert.equal(combinations(GUIDE_MEATS, 3).length, 10);
    assert.deepEqual(
      combinations(GUIDE_MEATS, 2)[0].map((m) => m.vi),
      ["Tái", "Nạm"],
    );
    const prices = meatGuidePrices([
      { nameVi: "Phở truyền thống", items: [{ nameVi: "Phở tô nhỏ", price: 35000 }, { nameVi: "Phở 2 món", price: 55000 }, { nameVi: "Phở 3 món", price: 65000 }] },
      { nameVi: "Phở thố đá", items: [{ nameVi: "Phở 3  món", price: 85000 }] },
    ]);
    assert.deepEqual(prices, { small: 35000, one: null, two: 55000, three: 65000, threeStone: 85000 });
  });
});
