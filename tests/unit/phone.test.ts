import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { isValidVnPhone, normalizePhone } from "../../src/lib/phone";

describe("số điện thoại Việt Nam", () => {
  it("chuẩn hoá khoảng trắng, dấu chấm/gạch và +84", () => {
    assert.equal(normalizePhone("0901 234 567"), "0901234567");
    assert.equal(normalizePhone("+84 90-123-4567"), "0901234567");
    assert.equal(normalizePhone("(028) 3822.1234"), "02838221234");
  });

  it("nhận số 10–11 chữ số bắt đầu bằng 0, từ chối số sai", () => {
    assert.equal(isValidVnPhone("0901 234 567"), true);
    assert.equal(isValidVnPhone("+84901234567"), true);
    assert.equal(isValidVnPhone("090123"), false);
    assert.equal(isValidVnPhone("abc"), false);
  });
});
