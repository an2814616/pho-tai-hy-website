import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { fold } from "../../src/lib/fold";

describe("fold (tìm món không dấu)", () => {
  it("bỏ dấu, chữ thường, đ → d", () => {
    assert.equal(fold("Phở Tái Đặc Biệt"), "pho tai dac biet");
    assert.equal(fold("GẦU"), "gau");
  });

  it("gõ có dấu hay không dấu đều khớp cùng một món", () => {
    const dish = fold("Phở Tái Gầu – gầu bò béo");
    for (const query of ["gau", "GẦU", "phở tái", "pho tai gau"]) {
      const words = fold(query).split(/\s+/);
      assert.ok(words.every((w) => dish.includes(w)), query);
    }
  });
});
