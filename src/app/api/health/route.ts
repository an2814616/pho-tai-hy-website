import { connection, NextResponse } from "next/server";
import { db } from "@/server/db";

const DB_TIMEOUT_MS = 3000;

/**
 * Kiểm tra sống cho công cụ theo dõi (UptimeRobot, Docker healthcheck… – G5).
 * Hỏi DB `SELECT 1` (tối đa 3 giây): được → 200 "healthy", lỗi → 503 "unhealthy".
 * Không trả chi tiết lỗi (tránh lộ cấu hình); lỗi được ghi vào log máy chủ.
 */
export async function GET() {
  await connection(); // luôn chạy lúc request, không prerender lúc build
  const started = Date.now();
  let dbOk = false;
  try {
    await Promise.race([
      db.$queryRaw`SELECT 1`,
      new Promise((_, reject) => setTimeout(() => reject(new Error("DB health check timed out")), DB_TIMEOUT_MS)),
    ]);
    dbOk = true;
  } catch (error) {
    console.error("[health] database check failed:", error instanceof Error ? error.message : error);
  }

  return NextResponse.json(
    {
      status: dbOk ? "healthy" : "unhealthy",
      database: dbOk ? "ok" : "error",
      responseMs: Date.now() - started,
      timestamp: new Date().toISOString(),
      service: "pho-tai-hy",
    },
    { status: dbOk ? 200 : 503, headers: { "Cache-Control": "no-store" } },
  );
}
