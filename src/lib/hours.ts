import type { Lang } from "./i18n";

/** Múi giờ quán (mọi tính toán "hôm nay / đang mở" theo giờ Việt Nam, không theo máy chủ). */
export const SHOP_TIME_ZONE = "Asia/Ho_Chi_Minh";

export type DayHours = {
  /** 0 = Chủ nhật … 6 = Thứ bảy */
  dayOfWeek: number;
  isClosed: boolean;
  opensMinute: number;
  closesMinute: number;
};

export type SpecialDay = {
  /** "YYYY-MM-DD" theo giờ Việt Nam */
  date: string;
  isClosed: boolean;
  opensMinute: number | null;
  closesMinute: number | null;
  noteVi: string | null;
  noteEn: string | null;
};

export const DAY_NAMES: Record<Lang, string[]> = {
  vi: ["Chủ nhật", "Thứ hai", "Thứ ba", "Thứ tư", "Thứ năm", "Thứ sáu", "Thứ bảy"],
  en: ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"],
};

/** Thứ tự hiển thị: Thứ hai → Chủ nhật. */
export const WEEK_ORDER = [1, 2, 3, 4, 5, 6, 0];

/** 360 → "06:00". */
export function formatMinute(minute: number): string {
  const m = ((minute % 1440) + 1440) % 1440;
  return `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
}

/** "06:00" → 360; sai định dạng → null. */
export function parseTime(value: string): number | null {
  const match = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(value.trim());
  return match ? Number(match[1]) * 60 + Number(match[2]) : null;
}

/**
 * Giờ cho khách đọc: 360 → "6:00 sáng" / "6:00 AM", 1320 → "10:00 tối" / "10:00 PM" (nhiều khách không quen "22:00").
 * Chỉ để hiển thị – CMS, JSON-LD và khung giờ đặt món vẫn dùng `formatMinute` (24 giờ).
 */
export function formatClock(minute: number, lang: Lang): string {
  const m = ((minute % 1440) + 1440) % 1440;
  const hour = Math.floor(m / 60);
  const time = `${hour % 12 || 12}:${String(m % 60).padStart(2, "0")}`;
  if (lang === "vi") return `${time} ${partOfDay(m)}`;
  return `${time} ${hour < 12 ? "AM" : "PM"}`;
}

/** "6:00 sáng – 10:00 tối" / "6:00 AM – 10:00 PM". */
export function formatRange(opens: number, closes: number, lang: Lang): string {
  return `${formatClock(opens, lang)} – ${formatClock(closes, lang)}`;
}

/** Ngày, thứ, phút hiện tại theo giờ Việt Nam. */
export function shopNow(now: Date = new Date()): { date: string; dayOfWeek: number; minute: number } {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-CA", {
      timeZone: SHOP_TIME_ZONE,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
      weekday: "short",
    })
      .formatToParts(now)
      .map((p) => [p.type, p.value]),
  );
  const weekdays = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  return {
    date: `${parts.year}-${parts.month}-${parts.day}`,
    dayOfWeek: weekdays.indexOf(parts.weekday),
    minute: Number(parts.hour) * 60 + Number(parts.minute),
  };
}

/** "YYYY-MM-DD" ± n ngày (không phụ thuộc múi giờ máy chủ). */
export function addDays(isoDate: string, days: number): string {
  const d = new Date(`${isoDate}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

type Interval = { opens: number; closes: number } | null;

/** Khung giờ của một ngày cụ thể (ngày đặc biệt ghi đè giờ cố định); null = nghỉ. */
export function hoursOn(
  isoDate: string,
  dayOfWeek: number,
  weekly: DayHours[],
  special: SpecialDay[],
): Interval {
  const sp = special.find((s) => s.date === isoDate);
  if (sp) {
    if (sp.isClosed || sp.opensMinute === null || sp.closesMinute === null) return null;
    return { opens: sp.opensMinute, closes: sp.closesMinute };
  }
  const day = weekly.find((d) => d.dayOfWeek === dayOfWeek);
  if (!day || day.isClosed) return null;
  return { opens: day.opensMinute, closes: day.closesMinute };
}

/** Khung giờ qua nửa đêm khi giờ đóng ≤ giờ mở (vd. 18:00 – 02:00). */
function spansMidnight(interval: NonNullable<Interval>): boolean {
  return interval.closes <= interval.opens;
}

/** Quán có đang mở lúc `now` không (tính cả khung giờ của hôm qua kéo dài qua nửa đêm). */
export function isOpenAt(weekly: DayHours[], special: SpecialDay[], now: Date = new Date()): boolean {
  const { date, dayOfWeek, minute } = shopNow(now);
  const today = hoursOn(date, dayOfWeek, weekly, special);
  if (today) {
    if (spansMidnight(today) ? minute >= today.opens : minute >= today.opens && minute < today.closes) {
      return true;
    }
  }
  const yesterday = hoursOn(addDays(date, -1), (dayOfWeek + 6) % 7, weekly, special);
  return Boolean(yesterday && spansMidnight(yesterday) && minute < yesterday.closes);
}

/**
 * Cả 7 ngày đều mở cùng một khung giờ → khung giờ đó (để gộp bảng thành "Mở cửa tất cả các ngày"); khác → null.
 * Chỉ xét giờ cố định trong tuần – ngày đặc biệt hiện riêng ở mục "Sắp tới".
 */
export function uniformHours(weekly: DayHours[]): NonNullable<Interval> | null {
  const days = WEEK_ORDER.map((d) => weekly.find((h) => h.dayOfWeek === d));
  const [first] = days;
  if (!first || days.some((d) => !d || d.isClosed || d.opensMinute !== first.opensMinute || d.closesMinute !== first.closesMinute)) {
    return null;
  }
  return { opens: first.opensMinute, closes: first.closesMinute };
}

/** "6:00 sáng – 10:00 tối" hoặc "Nghỉ"/"Closed" cho một ngày. */
export function describeInterval(interval: Interval, lang: Lang): string {
  if (!interval) return lang === "vi" ? "Nghỉ" : "Closed";
  return formatRange(interval.opens, interval.closes, lang);
}

/** "Thứ bảy, 14/02/2027" / "Saturday, 14 Feb 2027" cho ngày đặc biệt. */
export function formatShopDate(isoDate: string, lang: Lang): string {
  return new Intl.DateTimeFormat(lang === "vi" ? "vi-VN" : "en-GB", {
    timeZone: "UTC",
    weekday: "long",
    day: "2-digit",
    month: lang === "vi" ? "2-digit" : "short",
    year: "numeric",
  }).format(new Date(`${isoDate}T00:00:00Z`));
}

/** Khung giờ hôm nay (giờ VN) + trạng thái đang mở – dùng cho footer và trang Liên hệ. */
export function todayStatus(weekly: DayHours[], special: SpecialDay[], now: Date = new Date()) {
  const { date, dayOfWeek } = shopNow(now);
  return {
    date,
    dayOfWeek,
    today: hoursOn(date, dayOfWeek, weekly, special),
    special: special.find((s) => s.date === date) ?? null,
    isOpen: isOpenAt(weekly, special, now),
  };
}

/**
 * Mốc thay đổi trạng thái kế tiếp (giờ VN), tính lúc khách xem trang:
 * - đang mở → giờ đóng (`nextDay` khi khung giờ hôm nay kéo qua nửa đêm);
 * - đang đóng → lần mở kế tiếp trong 7 ngày tới (`dayOffset` 0 = hôm nay, 1 = mai…), có xét ngày đặc biệt;
 * - không có ngày mở nào trong 7 ngày tới → `opens: null`.
 */
/** Còn từng này phút trở xuống là báo "Sắp đóng · còn N phút" – khách biết có kịp ghé / đặt không. */
export const CLOSING_SOON_MINUTES = 30;

export type NextChange =
  /** `minutesLeft`: số phút còn tới giờ đóng (tính cả khung qua nửa đêm). */
  | { isOpen: true; closesMinute: number; nextDay: boolean; minutesLeft: number }
  | { isOpen: false; opens: { minute: number; dayOffset: number; dayOfWeek: number } | null };

export function nextChange(weekly: DayHours[], special: SpecialDay[], now: Date = new Date()): NextChange {
  const { date, dayOfWeek, minute } = shopNow(now);
  const today = hoursOn(date, dayOfWeek, weekly, special);
  const yesterday = hoursOn(addDays(date, -1), (dayOfWeek + 6) % 7, weekly, special);

  // Còn trong khung giờ qua đêm của hôm qua (vd. 01:00, khung 18:00 – 02:00).
  if (yesterday && spansMidnight(yesterday) && minute < yesterday.closes) {
    return { isOpen: true, closesMinute: yesterday.closes, nextDay: false, minutesLeft: yesterday.closes - minute };
  }
  if (today) {
    if (spansMidnight(today) && minute >= today.opens) {
      return { isOpen: true, closesMinute: today.closes, nextDay: true, minutesLeft: today.closes + 24 * 60 - minute };
    }
    if (!spansMidnight(today) && minute >= today.opens && minute < today.closes) {
      return { isOpen: true, closesMinute: today.closes, nextDay: false, minutesLeft: today.closes - minute };
    }
    if (minute < today.opens) {
      return { isOpen: false, opens: { minute: today.opens, dayOffset: 0, dayOfWeek } };
    }
  }
  for (let offset = 1; offset <= 7; offset++) {
    const dow = (dayOfWeek + offset) % 7;
    const interval = hoursOn(addDays(date, offset), dow, weekly, special);
    if (interval) return { isOpen: false, opens: { minute: interval.opens, dayOffset: offset, dayOfWeek: dow } };
  }
  return { isOpen: false, opens: null };
}

/** Buổi trong ngày: "đêm" (0–4 giờ), "sáng", "trưa", "chiều", "tối". */
function partOfDay(minute: number): string {
  if (minute < 4 * 60) return "đêm";
  if (minute < 11 * 60) return "sáng";
  if (minute < 13 * 60) return "trưa";
  if (minute < 18 * 60) return "chiều";
  return "tối";
}

/**
 * Câu trạng thái ngắn: "Đang mở · đến 10:00 tối", "Sắp đóng · còn 25 phút", "Đã đóng · mở lại 6:00 sáng mai",
 * "Đã đóng · mở lại Thứ hai 6:00 sáng", "Tạm nghỉ" (en tương ứng, giờ AM/PM).
 */
export function describeNextChange(change: NextChange, lang: Lang): string {
  const vi = lang === "vi";
  if (change.isOpen) {
    if (change.minutesLeft <= CLOSING_SOON_MINUTES) {
      return vi ? `Sắp đóng · còn ${change.minutesLeft} phút` : `Closing soon · ${change.minutesLeft} min left`;
    }
    const time = formatClock(change.closesMinute, lang);
    if (vi) return `Đang mở · đến ${time}${change.nextDay ? " mai" : ""}`;
    return `Open now · until ${time}${change.nextDay ? " tomorrow" : ""}`;
  }
  if (!change.opens) return vi ? "Tạm nghỉ" : "Temporarily closed";
  const { minute, dayOffset, dayOfWeek } = change.opens;
  const time = formatClock(minute, lang);
  if (vi) {
    if (dayOffset === 0) return `Đã đóng · mở lúc ${time}`;
    if (dayOffset === 1) return `Đã đóng · mở lại ${time} mai`;
    return `Đã đóng · mở lại ${DAY_NAMES.vi[dayOfWeek]} ${time}`;
  }
  if (dayOffset === 0) return `Closed · opens at ${time}`;
  if (dayOffset === 1) return `Closed · opens ${time} tomorrow`;
  return `Closed · opens ${DAY_NAMES.en[dayOfWeek]} ${time}`;
}

/** Việt Nam không đổi giờ mùa hè → luôn UTC+7. */
const SHOP_UTC_OFFSET = "+07:00";

/** "2026-11-20T09:30" (giờ VN, từ <input type="datetime-local">) → Date; sai định dạng → null. */
export function parseShopDateTime(value: string): Date | null {
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value)) return null;
  const date = new Date(`${value}:00${SHOP_UTC_OFFSET}`);
  return Number.isNaN(date.getTime()) || addDays(value.slice(0, 10), 0) !== value.slice(0, 10) ? null : date;
}

/** Date → "2026-11-20T09:30" theo giờ VN (giá trị cho <input type="datetime-local">). */
export function toShopDateTimeInput(date: Date): string {
  const vn = new Date(date.getTime() + 7 * 60 * 60 * 1000);
  return vn.toISOString().slice(0, 16);
}

/** "09:30" theo giờ VN. */
export function formatShopTime(date: Date): string {
  return toShopDateTimeInput(date).slice(11);
}

/** "20/11/2026 09:30" / "20 Nov 2026, 09:30" theo giờ VN. */
export function formatShopDateTime(date: Date, lang: Lang): string {
  const time = toShopDateTimeInput(date).slice(11);
  return lang === "vi" ? `${formatShopDay(date, lang)} ${time}` : `${formatShopDay(date, lang)}, ${time}`;
}

/** "20/11/2026" / "20 Nov 2026" – ngày (giờ VN) của một thời điểm. */
export function formatShopDay(date: Date, lang: Lang): string {
  return new Intl.DateTimeFormat(lang === "vi" ? "vi-VN" : "en-GB", {
    timeZone: SHOP_TIME_ZONE,
    day: "2-digit",
    month: lang === "vi" ? "2-digit" : "short",
    year: "numeric",
  }).format(date);
}
