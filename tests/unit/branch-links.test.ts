import assert from "node:assert/strict";
import { test } from "node:test";
import { googlePlaceRef } from "../../src/lib/branch-links";

const branch = { name: "Phở Tài Hy", latitude: 10.021229, longitude: 105.741588 };

test("googlePlaceRef: lấy mã địa điểm từ link Google Maps dài", () => {
  const ref = googlePlaceRef(
    { ...branch, googleMapsUrl: "https://www.google.com/maps/place/X/@10.02,105.73,17z/data=!4m6!3m5!1s0x31a089019a277ce5:0x851dce7da28ae2a4!8m2" },
    "vi",
  );
  assert.ok(ref);
  assert.match(ref.embedUrl, /^https:\/\/www\.google\.com\/maps\/embed\?pb=.*0x31a089019a277ce5%3A0x851dce7da28ae2a4/);
  assert.match(ref.reviewsUrl, /0x31a089019a277ce5:0x851dce7da28ae2a4!9m1!1b1/);
});

test("googlePlaceRef: link rút gọn, link trống hoặc thiếu toạ độ → null", () => {
  assert.equal(googlePlaceRef({ ...branch, googleMapsUrl: "https://maps.app.goo.gl/abc" }, "vi"), null);
  assert.equal(googlePlaceRef({ ...branch, googleMapsUrl: null }, "vi"), null);
  assert.equal(googlePlaceRef({ ...branch, latitude: null, googleMapsUrl: "https://x/!1s0x1:0x2!8m2" }, "vi"), null);
});
