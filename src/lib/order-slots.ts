import { addDays, formatMinute, hoursOn, shopNow, type DayHours, type SpecialDay } from "./hours";

/** Bếp cần tối thiểu bấy nhiêu phút trước giờ nhận được chọn. */
export const ORDER_LEAD_MINUTES = 30;
/** Bước chọn giờ nhận. */
export const ORDER_SLOT_STEP = 15;

export type PickupSlot = {
  /** "HH:MM" theo giờ VN – giá trị gửi lên form */
  value: string;
  /** Thời điểm thật (đã tính cả trường hợp qua nửa đêm) */
  at: Date;
};

/**
 * Các mốc giờ nhận trong **khung giờ mở cửa đang diễn ra** (giờ VN): từ bây giờ + 30 phút,
 * làm tròn lên mốc 15 phút, tới giờ đóng cửa. Quán đang đóng → [].
 * Máy chủ tính lại danh sách này khi nhận đơn, nên giá trị client gửi lên chỉ hợp lệ nếu còn trong danh sách.
 */
export function pickupSlots(weekly: DayHours[], special: SpecialDay[], now: Date = new Date()): PickupSlot[] {
  const { date, dayOfWeek, minute } = shopNow(now);
  let end: number | null = null;

  // Còn trong khung qua đêm của hôm qua (vd. 01:00 với khung 18:00 – 02:00).
  const yesterday = hoursOn(addDays(date, -1), (dayOfWeek + 6) % 7, weekly, special);
  if (yesterday && yesterday.closes <= yesterday.opens && minute < yesterday.closes) {
    end = yesterday.closes;
  } else {
    const today = hoursOn(date, dayOfWeek, weekly, special);
    if (today && minute >= today.opens) {
      const closes = today.closes <= today.opens ? today.closes + 1440 : today.closes;
      if (minute < closes) end = closes;
    }
  }
  if (end === null) return [];

  const midnight = new Date(`${date}T00:00:00+07:00`).getTime();
  const first = Math.ceil((minute + ORDER_LEAD_MINUTES) / ORDER_SLOT_STEP) * ORDER_SLOT_STEP;
  const slots: PickupSlot[] = [];
  for (let m = first; m <= end; m += ORDER_SLOT_STEP) {
    slots.push({ value: formatMinute(m), at: new Date(midnight + m * 60_000) });
  }
  return slots;
}
