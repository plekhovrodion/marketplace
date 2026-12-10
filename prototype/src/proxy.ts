import { NextResponse, type NextRequest } from "next/server";
import { asset } from "./lib/base";
import { canonicalDestination } from "./lib/routes";

export function proxy(request: NextRequest) {
  if (request.method !== "GET" && request.method !== "HEAD") return NextResponse.next();
  const { pathname, searchParams } = request.nextUrl;
  const destination = canonicalDestination(pathname, searchParams);
  if (destination) return NextResponse.redirect(new URL(asset(destination), request.url), 301);
  if (/^\/kruzhok\/?$/.test(pathname)) {
    // «-» не может быть ЧПУ организации, поэтому экран карточки вернёт 404.
    return NextResponse.rewrite(new URL(asset("/catalog/orgs/-/"), request.url));
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/", "/index.php", "/kruzhki/:path*", "/kruzhok/:path*", "/catalog/:path*"],
};
