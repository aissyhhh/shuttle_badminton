import { NextRequest, NextResponse } from "next/server";

export function middleware(request: NextRequest) {
  const pathname = request.nextUrl.pathname;

  const token = request.cookies.get("token")?.value;
  const role = request.cookies.get("role")?.value;

  const isAdminRoute = pathname.startsWith("/admin");
  const isWasitRoute = pathname.startsWith("/wasit");

  const isLoginPage = pathname === "/admin/login";
  const isForgotPassword = pathname === "/admin/lupa-password";

  if (isLoginPage || isForgotPassword) {
    if (token && role === "admin") {
      return NextResponse.redirect(new URL("/admin", request.url));
    }

    if (token && role === "wasit") {
      return NextResponse.redirect(
        new URL("/wasit/dashboard", request.url)
      );
    }

    return NextResponse.next();
  }

  if ((isAdminRoute || isWasitRoute) && !token) {
    return NextResponse.redirect(
      new URL("/admin/login", request.url)
    );
  }

  // hlmn admin hanya boleh diakses admin
  if (isAdminRoute && role !== "admin") {
    if (role === "wasit" && token) {
      return NextResponse.redirect(
        new URL("/wasit/dashboard", request.url)
      );
    }

    return NextResponse.redirect(
      new URL("/admin/login", request.url)
    );
  }

  // hlaman wasit hanya boleh diakses wasit
  if (isWasitRoute && role !== "wasit") {
    if (role === "admin" && token) {
      return NextResponse.redirect(
        new URL("/admin", request.url)
      );
    }

    return NextResponse.redirect(
      new URL("/admin/login", request.url)
    );
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/admin/:path*", "/wasit/:path*"],
};
