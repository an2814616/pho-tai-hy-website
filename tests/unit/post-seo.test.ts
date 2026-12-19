import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { postDescription, postHasLang, postTitle } from "../../src/lib/post-seo";

describe("postHasLang", () => {
  it("bản Anh cần cả tiêu đề lẫn nội dung", () => {
    assert.equal(postHasLang({ titleEn: null, bodyEn: null }, "vi"), true);
    assert.equal(postHasLang({ titleEn: null, bodyEn: "Text" }, "en"), false);
    assert.equal(postHasLang({ titleEn: "Title", bodyEn: " " }, "en"), false);
    assert.equal(postHasLang({ titleEn: "Title", bodyEn: "Text" }, "en"), true);
  });
});

describe("postDescription", () => {
  it("tóm tắt quá ngắn thì nối đoạn đầu, bỏ qua đề mục", () => {
    assert.equal(postDescription("Bàn về Gù Bò", "## Mở đầu\n\nGù là phần thịt ở vai.", "T"), "Bàn về Gù Bò. Gù là phần thịt ở vai.");
  });
  it("tóm tắt đủ dài thì giữ nguyên", () => {
    const excerpt = "phở ".repeat(20).trim();
    assert.equal(postDescription(excerpt, "Đoạn đầu.", "T"), excerpt);
  });
});

describe("postTitle", () => {
  it("tiêu đề dài bỏ đuôi tên quán", () => {
    assert.equal(postTitle("Ngắn"), "Ngắn");
    assert.deepEqual(postTitle("a".repeat(51)), { absolute: "a".repeat(51) });
  });
});
