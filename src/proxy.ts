import { getSessionCookie } from "better-auth/cookies";
import { NextResponse, type NextRequest } from "next/server";

/**
 * Chặn sớm (optimistic): vào /admin/* mà không có cookie phiên → về trang đăng nhập.
 * Chỉ kiểm tra có cookie, KHÔNG xác thực; lớp bảo vệ thật là requireUser()/requireRole()
 * trong src/server/auth/session.ts.
 */
export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  if (pathname === "/admin/login") return NextResponse.next();

  if (!getSessionCookie(request)) {
    return NextResponse.redirect(new URL("/admin/login", request.url));
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/admin", "/admin/:path*"],
};
