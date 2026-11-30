import assert from "node:assert/strict";
import { test } from "node:test";
import { boldParts, metaText, parsePostBody } from "../../src/lib/post-body";

test("đề mục #: bỏ dòng trùng tiêu đề bài, ## → H2, ### → H3", () => {
  assert.deepEqual(parsePostBody("# Lõi Rùa là gì?\r\n\r\nMở bài.\r\n\r\n## 1. Ở đâu\r\nĐoạn.\r\n### Nhỏ", "Lõi Rùa là gì?"), [
    { kind: "paragraph", text: "Mở bài." },
    { kind: "heading", level: 2, text: "1. Ở đâu" },
    { kind: "paragraph", text: "Đoạn." },
    { kind: "heading", level: 3, text: "Nhỏ" },
  ]);
});

test("'1. Tiêu đề' đứng riêng là đề mục; các bước đánh số liền nhau giữ nguyên", () => {
  assert.equal(parsePostBody("1. Gù Hoa là gì?\nĐoạn.", "x")[0].kind, "heading");
  assert.deepEqual(parsePostBody("1. Trụng bánh\n2. Chan nước", "x"), [
    { kind: "paragraph", text: "1. Trụng bánh\n2. Chan nước" },
  ]);
  assert.equal(parsePostBody("1. Đây là một câu văn bình thường.", "x")[0].kind, "paragraph");
});

test("gạch đầu dòng gộp thành một danh sách, đoạn văn giữ xuống dòng", () => {
  assert.deepEqual(parsePostBody("Gồm:\n- A\n- B\nHết\nbài", "x"), [
    { kind: "paragraph", text: "Gồm:" },
    { kind: "list", items: ["A", "B"] },
    { kind: "paragraph", text: "Hết\nbài" },
  ]);
});

test("metaText gộp xuống dòng và cắt ở ranh giới từ", () => {
  assert.equal(metaText("A!\r\nB"), "A! B");
  const cut = metaText("phở bò ".repeat(40), 50);
  assert.ok(cut.length <= 50 && /(phở|bò)…$/.test(cut));
});

test("chữ đậm: cả dòng → H3, câu văn / giữa câu → đoạn có khúc đậm", () => {
  assert.deepEqual(parsePostBody("**Bắp Hoa:**\n- **Giòn:** gân", "x"), [
    { kind: "heading", level: 3, text: "Bắp Hoa" },
    { kind: "list", items: ["**Giòn:** gân"] },
  ]);
  assert.equal(parsePostBody("**Một câu văn.**", "x")[0].kind, "paragraph");
  assert.deepEqual(boldParts("**Giòn:** gân"), [
    { text: "Giòn:", bold: true },
    { text: " gân", bold: false },
  ]);
});
