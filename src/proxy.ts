import { NextResponse, type NextRequest } from "next/server"
import { featureOf, isEnabled } from "@/lib/features"
import { inRedefined, officialPath } from "@/lib/redefined"
import { SESSION_COOKIE } from "@/lib/session-cookie"
import { activeAccount } from "@/lib/account-check"
import { verifyToken } from "@/lib/session-token"

// The only page anyone may post to: signing in
const OPEN = ["/login"]

/**
 * Pages send signed-out people to /login themselves (the (app) layout), because Next's redirect() writes a
 * relative Location that survives nordlyssolutions.com's proxy; a relative redirect from here crashes on
 * Vercel. This only blocks writes (server actions are POSTs) without a valid signed sign-in cookie, and
 * sections this deployment has switched off.
 */
export async function proxy(request: NextRequest) {
  // The path inside the app: without the base path (/uk, /uk/demo, /demo) if it's there
  const base = process.env.NEXT_PUBLIC_BASE_PATH ?? ""
  const raw = request.nextUrl.pathname
  const path = base && raw.startsWith(base) ? raw.slice(base.length) || "/" : raw
  // Locally the root app hands /demo over to the demo dev server, which checks it itself
  if (!base && (path === "/demo" || path.startsWith("/demo/"))) return NextResponse.next()
  // The redesign is on the live app only, not the online demo (the local demo keeps it, to try it without live data)
  if (base === "/uk/demo" && inRedefined(path)) return new NextResponse("Not found", { status: 404 })
  // The redesign has the same sections on and off as the official app
  const feature = featureOf(officialPath(path))
  if (feature && !isEnabled(feature)) return new NextResponse("Not found", { status: 404 })
  if (request.method === "GET" || request.method === "HEAD" || OPEN.includes(path)) return NextResponse.next()
  // Writes need a genuine (signed) sign-in cookie of an account that is still allowed in
  const session = await verifyToken(request.cookies.get(SESSION_COOKIE)?.value, "session")
  const allowed = session && (session.uid === "demo" ? base.endsWith("/demo") : await activeAccount(session.uid))
  if (!allowed) return new NextResponse(null, { status: 401 })
  return NextResponse.next()
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|api|favicon.ico|.*\.(?:png|jpg|svg|webp|ico)$).*)"],
}
