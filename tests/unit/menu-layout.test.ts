import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { resolveCategoryLayout, splitFeatured } from "../../src/lib/menu-layout";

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

  it("Món nổi bật: tối đa 3 món ★ theo thứ tự, món ★ thứ 4 về danh sách, thứ tự còn lại giữ nguyên", () => {
    const items = ["a", "b*", "c*", "d", "e*", "f*"].map((n) => ({ n, isFeatured: n.endsWith("*") }));
    const { featured, rest } = splitFeatured(items);
    assert.deepEqual(featured.map((i) => i.n), ["b*", "c*", "e*"]);
    assert.deepEqual(rest.map((i) => i.n), ["a", "d", "f*"]);
  });
});
