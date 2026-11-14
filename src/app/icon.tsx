import { ImageResponse } from "next/og";

// Favicon tạm cho tới khi có file logo gốc của quán: chữ "PH" màu giấy trên nền đỏ thương hiệu.
export const size = { width: 64, height: 64 };
export const contentType = "image/png";

export default function Icon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "#8e1f16",
          color: "#f7f2ea",
          fontSize: 34,
          fontWeight: 700,
          letterSpacing: -1,
          borderRadius: 12,
        }}
      >
        PH
      </div>
    ),
    size,
  );
}
