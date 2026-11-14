import { headers } from "next/headers";

/** IP khách (sau reverse proxy ở G5 cần cấu hình tin `x-forwarded-for` từ proxy). */
export async function clientIp(): Promise<string> {
  const h = await headers();
  return h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || "unknown";
}
