import { z } from "zod";
import { addDays, parseTime } from "@/lib/hours";
import { checked, text } from "@/server/menu/schemas";

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max, `Tối đa ${max} ký tự`)
    .transform((value) => value || null);

/** Số VN: 0xxxxxxxxx hoặc +84xxxxxxxxx (cho phép dấu cách, chấm, gạch khi nhập). */
const PHONE_PATTERN = /^(\+84|0)\d{9,10}$/;
const PHONE_MESSAGE = "Số điện thoại Việt Nam, vd. 0901 234 567 hoặc +84 901 234 567";
const phoneValid = (value: string) => PHONE_PATTERN.test(value.replace(/[\s.-]/g, ""));

const phone = z.string().trim().min(1, "Nhập số điện thoại").max(20, PHONE_MESSAGE).refine(phoneValid, PHONE_MESSAGE);

const optionalPhone = z
  .string()
  .trim()
  .max(20, PHONE_MESSAGE)
  .refine((value) => value === "" || phoneValid(value), PHONE_MESSAGE)
  .transform((value) => value || null);

/** Chỉ nhận link https (tránh javascript:, http:). */
const mapsUrl = z
  .string()
  .trim()
  .max(500, "Tối đa 500 ký tự")
  .refine((value) => {
    if (!value) return true;
    try {
      return new URL(value).protocol === "https:";
    } catch {
      return false;
    }
  }, "Dán link bắt đầu bằng https:// (vd. link chia sẻ từ Google Maps)")
  .transform((value) => value || null);

/**
 * Toạ độ quán (ADR 0003 – điểm xuất phát tính phí giao): dán "10.0341, 105.7880" chép từ Google Maps
 * (chuột phải lên quán → bấm dòng toạ độ). Để trống = chưa nhận giao tận nơi.
 */
const coordinates = z
  .string()
  .trim()
  .transform((value, ctx) => {
    if (!value) return { latitude: null, longitude: null };
    const match = value.match(/^(-?\d{1,2}(?:\.\d+)?)\s*[,;]?\s+(-?\d{1,3}(?:\.\d+)?)$|^(-?\d{1,2}(?:\.\d+)?),(-?\d{1,3}(?:\.\d+)?)$/);
    const lat = match ? Number(match[1] ?? match[3]) : NaN;
    const lng = match ? Number(match[2] ?? match[4]) : NaN;
    if (!(lat >= 8 && lat <= 24 && lng >= 102 && lng <= 110)) {
      ctx.addIssue({ code: "custom", message: "Dán toạ độ dạng “10.0341, 105.7880” (vĩ độ, kinh độ trong Việt Nam)" });
      return z.NEVER;
    }
    return { latitude: Math.round(lat * 1e6) / 1e6, longitude: Math.round(lng * 1e6) / 1e6 };
  });

export const DAYS = [0, 1, 2, 3, 4, 5, 6] as const;

export const branchSchema = z
  .object({
    name: z.string().trim().min(1, "Nhập tên quán").max(100, "Tối đa 100 ký tự"),
    address: z.string().trim().min(1, "Nhập địa chỉ").max(300, "Tối đa 300 ký tự"),
    phone,
    zaloPhone: optionalPhone,
    googleMapsUrl: mapsUrl,
    coordinates,
    hoursNoteVi: optionalText(300),
    hoursNoteEn: optionalText(300),
  })
  .transform(({ coordinates: coords, ...rest }) => ({ ...rest, ...coords }));

export type BranchInput = z.infer<typeof branchSchema>;

export type DayHoursInput = { dayOfWeek: number; isClosed: boolean; opensMinute: number; closesMinute: number };

type RawDay = { closed: boolean; opens: string; closes: string };

/** Một ngày trong tuần: nghỉ, hoặc có giờ mở/đóng hợp lệ (đóng ≤ mở = qua nửa đêm). */
function parseDay(dayOfWeek: number, raw: RawDay): DayHoursInput | string {
  const opens = parseTime(raw.opens);
  const closes = parseTime(raw.closes);
  if (raw.closed) {
    // Giữ giờ cũ (nếu hợp lệ) để lần sau bỏ "Nghỉ" không phải nhập lại.
    return { dayOfWeek, isClosed: true, opensMinute: opens ?? 360, closesMinute: closes ?? 1320 };
  }
  if (opens === null || closes === null) return "Nhập giờ mở và giờ đóng dạng HH:mm";
  if (opens === closes) return "Giờ mở và giờ đóng không được trùng nhau";
  return { dayOfWeek, isClosed: false, opensMinute: opens, closesMinute: closes };
}

export function readBranchForm(formData: FormData) {
  const values: Record<string, string | boolean> = {
    name: text(formData, "name"),
    address: text(formData, "address"),
    phone: text(formData, "phone"),
    zaloPhone: text(formData, "zaloPhone"),
    googleMapsUrl: text(formData, "googleMapsUrl"),
    coordinates: text(formData, "coordinates"),
    hoursNoteVi: text(formData, "hoursNoteVi"),
    hoursNoteEn: text(formData, "hoursNoteEn"),
  };
  for (const d of DAYS) {
    values[`closed_${d}`] = checked(formData, `closed_${d}`);
    values[`opens_${d}`] = text(formData, `opens_${d}`);
    values[`closes_${d}`] = text(formData, `closes_${d}`);
  }
  return values;
}

/** Kiểm tra cả form; trả lỗi theo tên ô (giờ: `hours_<thứ>`). */
export function parseBranchForm(values: Record<string, string | boolean>):
  | { ok: true; branch: BranchInput; hours: DayHoursInput[] }
  | { ok: false; fieldErrors: Partial<Record<string, string>> } {
  const fieldErrors: Partial<Record<string, string>> = {};
  const parsed = branchSchema.safeParse(values);
  if (!parsed.success) {
    for (const issue of parsed.error.issues) fieldErrors[String(issue.path[0])] ??= issue.message;
  }
  const hours: DayHoursInput[] = [];
  for (const d of DAYS) {
    const day = parseDay(d, {
      closed: values[`closed_${d}`] === true,
      opens: String(values[`opens_${d}`] ?? ""),
      closes: String(values[`closes_${d}`] ?? ""),
    });
    if (typeof day === "string") fieldErrors[`hours_${d}`] = day;
    else hours.push(day);
  }
  if (!parsed.success || Object.keys(fieldErrors).length > 0) return { ok: false, fieldErrors };
  return { ok: true, branch: parsed.data, hours };
}

/* ───────────── Ngày đặc biệt ───────────── */

export type SpecialDayInput = {
  date: string;
  isClosed: boolean;
  opensMinute: number | null;
  closesMinute: number | null;
  noteVi: string | null;
  noteEn: string | null;
};

export function readSpecialDayForm(formData: FormData) {
  return {
    date: text(formData, "date"),
    isClosed: checked(formData, "isClosed"),
    opens: text(formData, "opens"),
    closes: text(formData, "closes"),
    noteVi: text(formData, "noteVi"),
    noteEn: text(formData, "noteEn"),
  };
}

/** `today` = ngày hiện tại theo giờ VN; chỉ nhận ngày từ hôm nay đến 1 năm tới. */
export function specialDaySchema(today: string) {
  const maxDate = addDays(today, 366);
  return z
    .object({
      date: z
        .string()
        .regex(/^\d{4}-\d{2}-\d{2}$/, "Chọn ngày")
        .refine((value) => addDays(value, 0) === value, "Ngày không hợp lệ")
        .refine((value) => value >= today, "Chỉ thêm được ngày từ hôm nay trở đi")
        .refine((value) => value <= maxDate, "Chỉ thêm được ngày trong vòng 1 năm tới"),
      isClosed: z.boolean(),
      opens: z.string(),
      closes: z.string(),
      noteVi: optionalText(200),
      noteEn: optionalText(200),
    })
    .transform((raw, ctx): SpecialDayInput => {
      let opensMinute: number | null = null;
      let closesMinute: number | null = null;
      if (!raw.isClosed) {
        opensMinute = parseTime(raw.opens);
        closesMinute = parseTime(raw.closes);
        if (opensMinute === null || closesMinute === null || opensMinute === closesMinute) {
          ctx.addIssue({
            code: "custom",
            path: ["opens"],
            message: "Nhập giờ mở và giờ đóng (HH:mm, không trùng nhau), hoặc chọn \"Nghỉ cả ngày\"",
          });
          return z.NEVER;
        }
      }
      return {
        date: raw.date,
        isClosed: raw.isClosed,
        opensMinute,
        closesMinute,
        noteVi: raw.noteVi,
        noteEn: raw.noteEn,
      };
    });
}
