import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { dishParts } from "../../src/lib/menu-parts";

describe("thành phần đọc từ tên món", () => {
  it("phở 1 món / 2 món, kể cả tên hai chữ", () => {
    assert.deepEqual(dishParts("Phở Tái"), ["Tái"]);
    assert.deepEqual(dishParts("Phở Tái Gân"), ["Tái", "Gân"]);
    assert.deepEqual(dishParts("Phở Tái Lăn"), ["Tái Lăn"]);
    assert.deepEqual(dishParts("Phở Bắp Gầu"), ["Bắp", "Gầu"]);
    assert.deepEqual(dishParts("Phở Bắp Hoa"), ["Bắp Hoa"]);
    assert.deepEqual(dishParts("Phở Thập Cẩm"), ["Thập Cẩm"]);
  });

  it("súp nhiều thành phần", () => {
    assert.deepEqual(dishParts("Súp Tủy Tái Trứng Hàu"), ["Tủy", "Tái", "Trứng", "Hàu"]);
  });

  it("gặp từ lạ thì không đoán", () => {
    assert.deepEqual(dishParts("Phở nhỏ"), []);
    assert.deepEqual(dishParts("Tủy heo"), []);
    assert.deepEqual(dishParts("Phở Tái Đặc Biệt"), []);
  });

  it("chữ thường / tổ hợp dấu (NFD) vẫn nhận", () => {
    assert.deepEqual(dishParts("phở tái nạm"), ["Tái", "Nạm"]);
    assert.deepEqual(dishParts("Phở Tái Nạm".normalize("NFD")), ["Tái", "Nạm"]);
  });
});
