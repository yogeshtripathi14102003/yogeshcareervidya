import { NextResponse } from "next/server";
import { legacyRedirect } from "@/config/legacyRoutes";
import { PRIVATE_PREFIXES } from "@/config/seo";

// Section -> roles allowed to enter it, and where to send them if they can't.
// Must live at src/middleware.js for Next.js to run it.
const PROTECTED_SECTIONS = [
  { prefix: "/admin", roles: ["admin", "subadmin"], loginPath: "/login" },
  { prefix: "/counsellor-dashboard", roles: ["counselor"], loginPath: "/counsellor-login" },
  { prefix: "/user", roles: ["user"], loginPath: "/login" },
];

const LOGIN_PAGES = ["/login", "/counsellor-login"];

const dashboardFor = (role) =>
  role === "admin" || role === "subadmin" ? "/admin" : role === "counselor" ? "/counsellor-dashboard" : "/user";

const isPrivate = (p) => PRIVATE_PREFIXES.some((x) => p === x || p.startsWith(x + "/"));

function withNoIndex(res, pathname) {
  if (isPrivate(pathname)) res.headers.set("X-Robots-Tag", "noindex, nofollow");
  return res;
}

export function middleware(request) {
  let { pathname } = request.nextUrl;
  try {
    pathname = decodeURIComponent(pathname);
  } catch {}

  // 1. Old URLs (capital letters / misspellings) -> permanent redirect.
  const moved = legacyRedirect(pathname);
  if (moved) {
    const url = request.nextUrl.clone();
    url.pathname = moved;
    return NextResponse.redirect(url, 301);
  }

  // 2. Login pages: logged-in users go straight to their dashboard.
  // refreshToken is httpOnly (can't be forged by page JS); userRole only picks
  // the section — the backend checks permissions on every API call.
  const hasSession = !!request.cookies.get("refreshToken")?.value;
  const rawRole = request.cookies.get("userRole")?.value;
  const role = rawRole === "student" ? "user" : rawRole; // old role name for normal users

  if (LOGIN_PAGES.includes(pathname) && hasSession && role) {
    return NextResponse.redirect(new URL(dashboardFor(role), request.url));
  }

  // 3. Dashboards need the right role.
  const section = PROTECTED_SECTIONS.find((s) => pathname === s.prefix || pathname.startsWith(s.prefix + "/"));
  if (section) {
    if (!hasSession || !role) {
      const loginUrl = new URL(section.loginPath, request.url);
      loginUrl.searchParams.set("redirect", pathname);
      return NextResponse.redirect(loginUrl);
    }
    if (!section.roles.includes(role)) {
      // Wrong role: send home rather than confirming the section exists.
      return NextResponse.redirect(new URL("/", request.url));
    }
  }

  return withNoIndex(NextResponse.next(), pathname);
}

export const config = {
  // Every page route; skips Next internals, proxied API/uploads/socket and files with an extension.
  matcher: ["/((?!_next/|api/|uploads/|socket\\.io|.*\\.[A-Za-z0-9]+$).*)"],
};
