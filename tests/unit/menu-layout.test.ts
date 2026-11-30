import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { boardPrice, menuBoxes, type CategoryLayout } from "../../src/lib/menu-layout";

const category = (nameVi: string, layout: CategoryLayout = "AUTO") => ({ nameVi, layout });
const names = (list: { nameVi: string }[]) => list.map((c) => c.nameVi);

describe("tờ menu", () => {
  it("các danh mục Phở chung một khung, món thêm nằm trong khung Phở, danh mục khác khung riêng", () => {
    const boxes = menuBoxes([
      category("Phở nhỏ"),
      category("Súp"),
      category("Phở 2 món"),
      category("Topping thêm"),
      category("Đồ gọi thêm", "PRICE_TAGS"),
    ]);
    assert.deepEqual(boxes.map((b) => b.kind), ["pho", "other"]);
    assert.deepEqual(names(boxes[0].categories), ["Phở nhỏ", "Phở 2 món"]);
    assert.deepEqual(names(boxes[0].extras), ["Topping thêm", "Đồ gọi thêm"]);
    assert.deepEqual(names(boxes[1].categories), ["Súp"]);
  });

  it("không có phở → món thêm vào khung cuối; chỉ có món thêm → vẫn hiện", () => {
    assert.deepEqual(names(menuBoxes([category("Topping thêm"), category("Súp"), category("Lẩu bò")])[1].extras), ["Topping thêm"]);
    assert.deepEqual(names(menuBoxes([category("Topping thêm")])[0].extras), ["Topping thêm"]);
    assert.deepEqual(menuBoxes([]), []);
  });

  it("giá kiểu tờ menu", () => {
    assert.equal(boardPrice(55000), "55K");
    assert.equal(boardPrice(12500), "12.500");
  });
});
