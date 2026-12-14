import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { describeNextChange, isOpenAt, nextChange, type DayHours, type SpecialDay } from "../../src/lib/hours";

/** Mọi ngày 06:00 – 22:00. */
const day = Array.from({ length: 7 }, (_, d): DayHours => ({ dayOfWeek: d, isClosed: false, opensMinute: 360, closesMinute: 1320 }));
/** Mọi ngày 18:00 – 02:00 hôm sau (qua nửa đêm). */
const night = Array.from({ length: 7 }, (_, d): DayHours => ({ dayOfWeek: d, isClosed: false, opensMinute: 1080, closesMinute: 120 }));
/** 21/11/2026 là thứ Bảy; giờ tính theo Việt Nam dù máy chạy test ở múi giờ nào. */
const at = (hhmm: string, date = "2026-11-21") => new Date(`${date}T${hhmm}:00+07:00`);
const status = (weekly: DayHours[], hhmm: string, special: SpecialDay[] = [], lang: "vi" | "en" = "vi") =>
  describeNextChange(nextChange(weekly, special, at(hhmm)), lang);

describe("isOpenAt", () => {
  it("mở trong khung giờ, đóng ngoài khung", () => {
    assert.equal(isOpenAt(day, [], at("05:59")), false);
    assert.equal(isOpenAt(day, [], at("06:00")), true);
    assert.equal(isOpenAt(day, [], at("21:59")), true);
    assert.equal(isOpenAt(day, [], at("22:00")), false);
  });

  it("khung qua nửa đêm: 01:00 vẫn mở, 02:00 đã đóng", () => {
    assert.equal(isOpenAt(night, [], at("23:00")), true);
    assert.equal(isOpenAt(night, [], at("01:00")), true);
    assert.equal(isOpenAt(night, [], at("02:00")), false);
    assert.equal(isOpenAt(night, [], at("12:00")), false);
  });

  it("ngày nghỉ đặc biệt thắng giờ hằng tuần", () => {
    const holiday: SpecialDay = { date: "2026-11-21", isClosed: true, opensMinute: null, closesMinute: null, noteVi: null, noteEn: null };
    assert.equal(isOpenAt(day, [holiday], at("12:00")), false);
  });
});

describe("describeNextChange", () => {
  it("đang mở → giờ đóng; còn ≤ 30 phút → sắp đóng", () => {
    assert.equal(status(day, "12:00"), "Đang mở · đến 10:00 tối");
    assert.equal(status(day, "21:29"), "Đang mở · đến 10:00 tối");
    assert.equal(status(day, "21:35"), "Sắp đóng · còn 25 phút");
    assert.equal(status(day, "21:35", [], "en"), "Closing soon · 25 min left");
  });

  it("đã đóng → giờ mở lại", () => {
    assert.equal(status(day, "05:00"), "Đã đóng · mở lúc 6:00 sáng");
    assert.equal(status(day, "22:00"), "Đã đóng · mở lại 6:00 sáng mai");
  });

  it("sắp đóng tính cả khung qua nửa đêm", () => {
    assert.equal(status(night, "23:00"), "Đang mở · đến 2:00 đêm mai");
    assert.equal(status(night, "01:40"), "Sắp đóng · còn 20 phút");
  });
});
