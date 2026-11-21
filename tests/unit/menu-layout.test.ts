import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { resolveCategoryLayout } from "../../src/lib/menu-layout";

const withPhoto = { image: { storageKey: "x" } };
const noPhoto = { image: null };

describe("kiểu hiển thị danh mục", () => {
  it("Tự động: có món có ảnh → thẻ, không có ảnh nào → dòng (giữ cách cũ)", () => {
    assert.equal(resolveCategoryLayout("AUTO", [noPhoto, withPhoto]), "cards");
    assert.equal(resolveCategoryLayout("AUTO", [noPhoto, noPhoto]), "rows");
  });

  it("Thẻ có ảnh: luôn thẻ, kể cả khi chưa món nào có ảnh", () => {
    assert.equal(resolveCategoryLayout("CARDS", [noPhoto]), "cards");
  });

  it("Dòng như thực đơn in: luôn dòng, kể cả khi món có ảnh", () => {
    assert.equal(resolveCategoryLayout("LIST", [withPhoto, withPhoto]), "rows");
  });
});
