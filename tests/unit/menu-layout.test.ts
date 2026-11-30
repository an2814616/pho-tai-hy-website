import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { resolveCategoryLayout, splitEditorial } from "../../src/lib/menu-layout";

const withPhoto = { image: { storageKey: "x" } };
const noPhoto = { image: null };

describe("kiểu hiển thị danh mục", () => {
  it("Tự động: từ 6 món → trưng bày (kể cả không ảnh)", () => {
    assert.equal(resolveCategoryLayout("AUTO", Array(6).fill(noPhoto)), "showcase");
    assert.equal(resolveCategoryLayout("AUTO", Array(5).fill(withPhoto)), "cards");
  });

  it("Thẻ giá: luôn thẻ giá, kể cả danh mục nhiều món có ảnh", () => {
    assert.equal(resolveCategoryLayout("PRICE_TAGS", Array(15).fill(withPhoto)), "tags");
  });

  it("Trưng bày: luôn trưng bày, kể cả danh mục ít món", () => {
    assert.equal(resolveCategoryLayout("SHOWCASE", [noPhoto]), "showcase");
  });

  it("Tự động dưới 6 món: có món có ảnh → thẻ, không có ảnh nào → dòng (giữ cách cũ)", () => {
    assert.equal(resolveCategoryLayout("AUTO", [noPhoto, withPhoto]), "cards");
    assert.equal(resolveCategoryLayout("AUTO", [noPhoto, noPhoto]), "rows");
  });

  it("Thẻ có ảnh: luôn thẻ, kể cả khi chưa món nào có ảnh", () => {
    assert.equal(resolveCategoryLayout("CARDS", [noPhoto]), "cards");
  });

  it("Dòng như thực đơn in: luôn dòng, kể cả khi món có ảnh", () => {
    assert.equal(resolveCategoryLayout("LIST", [withPhoto, withPhoto]), "rows");
  });

  const dish = (n: string, isFeatured: boolean, image: unknown, isAvailable = true) => ({ n, isFeatured, image, isAvailable });

  it("Trưng bày: món ★ có ảnh làm chủ lực, món có ảnh khác vào lưới, món không ảnh vào bảng giá", () => {
    const { lead, photos, list } = splitEditorial([
      dish("a", false, "x"),
      dish("b", true, null),
      dish("c", true, "x"),
      dish("d", false, null),
      dish("e", true, "x"),
    ]);
    assert.equal(lead?.n, "c");
    assert.deepEqual(photos.map((i) => i.n), ["a", "e"]);
    assert.deepEqual(list.map((i) => i.n), ["b", "d"]);
  });

  it("Trưng bày: món hết không làm chủ lực; không món nào có ảnh → không có chủ lực", () => {
    const soldOut = splitEditorial([dish("a", true, "x", false), dish("b", false, "x")]);
    assert.equal(soldOut.lead?.n, "b");
    assert.deepEqual(soldOut.photos.map((i) => i.n), ["a"]);
    assert.equal(splitEditorial([dish("a", true, null)]).lead, null);
  });
});
