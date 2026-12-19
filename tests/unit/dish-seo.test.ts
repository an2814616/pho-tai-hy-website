import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { DISH_INDEX_MIN_WORDS, isDishIndexable, titleMentionsDish, wordCount } from "../../src/lib/dish-seo";

const long = Array(DISH_INDEX_MIN_WORDS).fill("phở").join(" ");
const dish = { descriptionVi: long, descriptionEn: null, hasImage: true, layout: "AUTO" };

describe("isDishIndexable", () => {
  it("cần cả ảnh lẫn mô tả đủ dài, xét riêng từng ngôn ngữ", () => {
    assert.equal(isDishIndexable(dish, "vi"), true);
    assert.equal(isDishIndexable(dish, "en"), false);
    assert.equal(isDishIndexable({ ...dish, descriptionEn: long }, "en"), true);
    assert.equal(isDishIndexable({ ...dish, hasImage: false }, "vi"), false);
    assert.equal(isDishIndexable({ ...dish, descriptionVi: long.slice(4) }, "vi"), false);
  });
  it("topping không bao giờ lập chỉ mục", () => {
    assert.equal(isDishIndexable({ ...dish, layout: "PRICE_TAGS" }, "vi"), false);
  });
  it("dấu câu đứng riêng không tính là chữ", () => {
    assert.equal(wordCount("Tái – mềm ,  ngọt."), 3);
  });
});

describe("titleMentionsDish", () => {
  it("khớp tên phần thịt trong tiêu đề", () => {
    assert.equal(titleMentionsDish("Lõi Rùa Bò là gì?", "Phở Lõi Rùa"), true);
    assert.equal(titleMentionsDish("Bắp Hoa và Lõi Rùa khác nhau thế nào?", "Phở Bắp Hoa"), true);
    assert.equal(titleMentionsDish("Gù Hoa hay Bò Kobe?", "Phở Lõi Rùa"), false);
  });
  it("tên một chữ phải khớp cả cụm", () => {
    assert.equal(titleMentionsDish("Nhân viên thân thiện", "Phở Viên"), false);
    assert.equal(titleMentionsDish("Vì sao phở viên được yêu thích", "Phở Viên"), true);
  });
});
