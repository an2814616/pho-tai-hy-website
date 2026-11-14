import { ImageResponse } from "next/og";

// Icon tạm khi khách "Thêm vào màn hình chính" trên iPhone (iOS tự bo góc, nên để vuông).
export const size = { width: 180, height: 180 };
export const contentType = "image/png";

export default function AppleIcon() {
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
          fontSize: 92,
          fontWeight: 700,
          letterSpacing: -3,
        }}
      >
        PH
      </div>
    ),
    size,
  );
}
