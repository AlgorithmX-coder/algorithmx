import { NextRequest, NextResponse } from "next/server";

export function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;

  // Dev-only routes (the /dev preview harness + /test QA pages) must NEVER be
  // reachable in production: they expose internal tooling and unfinished
  // scaffolding. 404 them in prod; leave them open (no gate) in local dev so
  // iteration stays frictionless. The CI e2e job runs a production build with
  // E2E_TESTS=1 and plays modules through /dev/*; Vercel never sets that.
  if (pathname.startsWith("/dev") || pathname.startsWith("/test")) {
    if (process.env.NODE_ENV === "production" && process.env.E2E_TESTS !== "1") {
      return new NextResponse(null, { status: 404 });
    }
    return NextResponse.next();
  }

  // Site password is OFF (owner 2026-12-26): the site is open to the public.
  // Member areas keep their own sign-in and course checks. To put the password
  // back, flip SITE_PASSWORD_ON to true: the /password page, its POST endpoint
  // and the cookie check below are all kept. CI e2e runs with E2E_TESTS=1 and
  // always skips it.
  const SITE_PASSWORD_ON = false;

  if (SITE_PASSWORD_ON && process.env.E2E_TESTS !== "1") {
    const authed = req.cookies.get("site_auth")?.value === "v2";
    if (!authed) {
      const url = req.nextUrl.clone();
      url.pathname = "/password";
      url.search = "";
      return NextResponse.redirect(url);
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    /*
     * Match all paths except:
     *  - /password (the gate page itself needs no middleware)
     *  - /api/* (API routes)
     *  - /_next/* (Next.js internals: static, image, etc.)
     *  - /favicon.ico
     *  - /logos/* (static logo assets)
     *  - anything with a file extension (static files)
     * /dev and /test stay INCLUDED so the guard above can 404 them in prod.
     */
    "/((?!password|api|_next|favicon.ico|logos|.*\\..*).*)",
  ],
};
