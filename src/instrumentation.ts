import type { Instrumentation } from "next";

/**
 * Ghi lỗi máy chủ ra log (stdout/stderr – PM2/systemd/Docker giữ lại; G5) để tra cứu khi có sự cố.
 * Chỉ ghi đường dẫn (bỏ query string), phương thức, loại route, mã `digest` (trùng mã người dùng thấy
 * trên trang lỗi) và thông báo lỗi – KHÔNG ghi header, cookie, body hay query (có thể chứa dữ liệu khách).
 */
export const onRequestError: Instrumentation.onRequestError = async (error, request, context) => {
  const err = error as Error & { digest?: string; code?: unknown };
  const path = request.path.split("?")[0];
  console.error(
    JSON.stringify({
      level: "error",
      at: new Date().toISOString(),
      method: request.method,
      path,
      routeType: context.routeType,
      routePath: context.routePath,
      digest: err.digest,
      name: err.name,
      // Mã lỗi Prisma (vd. P1001 = không kết nối được DB) – không chứa dữ liệu khách.
      code: typeof err.code === "string" ? err.code : undefined,
      // Chỉ dòng đầu có nội dung, tối đa 200 ký tự: lỗi Prisma nhiều dòng có thể kèm giá trị dữ liệu (SĐT, địa chỉ…).
      message: (String(err.message ?? "").split("\n").find((line) => line.trim() !== "") ?? "").trim().slice(0, 200),
    }),
  );
};
