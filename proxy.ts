// proxy.ts — Next 16 request proxy (formerly middleware).
//
// A convenience gate, not the security boundary: it only checks that a Stytch session
// cookie exists so signed-out visitors land on /login. The ADXC API verifies the actual
// token on every request.
//
// /login is never redirected away from here — the login page does that itself once
// Stytch confirms the session, so a stale cookie can't cause a redirect loop.

import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE } from "@/lib/auth/config";
import {
    AUTH_REQUEST_COOKIE,
    AUTH_REQUEST_COOKIE_OPTIONS,
    hasAuthParams,
    parseAuthRequest,
    serializeAuthRequest,
    STATE_COOKIE,
} from "@/lib/connect/oauth";

/** The Miro popup (/connect) is for people who may have no account yet, so it isn't gated here. */
const isConnect = (pathname: string) =>
    pathname === "/connect" || pathname.startsWith("/connect/") || pathname.startsWith("/api/connect/");

/**
 * Miro opens /connect?client_id=…&redirect_uri=…&state=…&code_challenge=…&scope=…
 * Keep that request in an httpOnly cookie, start the popup afresh and drop the query from the URL.
 */
function enterConnect(request: NextRequest) {
    const authRequest = parseAuthRequest(request.nextUrl.searchParams);
    const target = new URL(authRequest ? "/connect" : "/connect/error?reason=bad-request", request.url);
    const res = NextResponse.redirect(target);
    res.cookies.delete(STATE_COOKIE);
    if (authRequest) res.cookies.set(AUTH_REQUEST_COOKIE, serializeAuthRequest(authRequest), AUTH_REQUEST_COOKIE_OPTIONS);
    else res.cookies.delete(AUTH_REQUEST_COOKIE);
    return res;
}

export function proxy(request: NextRequest) {
    const { pathname, search } = request.nextUrl;
    if (pathname === "/login") return NextResponse.next();
    if (pathname === "/connect" && hasAuthParams(request.nextUrl.searchParams)) return enterConnect(request);
    if (isConnect(pathname)) return NextResponse.next();

    const signedIn = request.cookies.has(SESSION_COOKIE);
    const devKey = Boolean(process.env.ADXC_DEV_API_KEY) && process.env.NODE_ENV !== "production";
    if (signedIn || devKey) return NextResponse.next();

    const login = new URL("/login", request.url);
    if (pathname !== "/") login.searchParams.set("next", `${pathname}${search}`);
    return NextResponse.redirect(login);
}

export const config = {
    matcher: ["/((?!_next|favicon.ico|.*\\..*).*)"],
};
