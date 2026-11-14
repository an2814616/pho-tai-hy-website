import { z } from "zod";
import type { CancelReason } from "@/generated/prisma/enums";

/** Lý do nhân viên chọn được khi huỷ (theo thứ tự hiện trên form). */
export const CANCEL_REASONS = [
  "SOLD_OUT",
  "BUSY",
  "OUT_OF_AREA",
  "CUSTOMER_REQUEST",
  "UNREACHABLE",
  "OTHER",
] as const satisfies readonly CancelReason[];

export const CANCEL_REASON_LABEL: Record<CancelReason, string> = {
  SOLD_OUT: "Hết món",
  BUSY: "Quán quá tải",
  OUT_OF_AREA: "Ngoài vùng giao",
  CUSTOMER_REQUEST: "Khách báo huỷ",
  UNREACHABLE: "Không gọi được khách",
  OTHER: "Khác",
  NOT_CONFIRMED: "Quán chưa nhận kịp (tự huỷ)",
};

export const CANCEL_NOTE_MAX = 200;

/** Form huỷ đơn trong CMS. Chọn "Khác" thì bắt buộc ghi chú. */
export const cancelOrderSchema = z
  .object({
    id: z.string().min(1).max(64),
    from: z.enum(["NEW", "PREPARING", "DELIVERING"]),
    reason: z.enum(CANCEL_REASONS, { error: "Chọn lý do huỷ" }),
    note: z
      .string()
      .trim()
      .max(CANCEL_NOTE_MAX, `Ghi chú tối đa ${CANCEL_NOTE_MAX} ký tự`)
      .transform((v) => v || null),
  })
  .refine((v) => v.reason !== "OTHER" || v.note !== null, {
    path: ["note"],
    message: "Chọn “Khác” thì ghi rõ lý do",
  });
