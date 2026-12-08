// lib/connect/oauth.ts — Miro's OAuth authorize request: read it from the first /connect URL,
// keep it in an httpOnly cookie for the rest of the popup, and check it every time it's read.
//
// Used by proxy.ts (which stores it on entry) and by the /connect route handlers and pages.

import type { MiroAuthRequest } from "./types";

export const AUTH_REQUEST_COOKIE = "adxc_connect_request";
/** How far the person has got (signed; see lib/connect/server/state.ts). Cleared when Miro opens the popup afresh. */
export const STATE_COOKIE = "adxc_connect_state";

const REQUIRED = ["client_id", "redirect_uri", "state", "code_challenge"] as const;
const OPTIONAL = ["code_challenge_method", "scope", "response_type"] as const;

/**
 * Where Miro may send the person back to. Checked on every read, so a tampered cookie can't
 * turn Cancel into an open redirect.
 */
// TODO(rob): confirm the exact redirect_uri registered for Miro (the brief says integrations.miro.com).
export const MIRO_REDIRECT_HOSTS = ["integrations.miro.com"];

/** True when the URL carries any of Miro's authorize parameters, i.e. this is the popup's first load. */
export const hasAuthParams = (params: URLSearchParams) => REQUIRED.some((k) => params.has(k));

/** Valid request or null. Accepts the query string of the first URL or the stored cookie value. */
export function parseAuthRequest(raw: URLSearchParams | string | undefined | null): MiroAuthRequest | null {
    if (!raw) return null;
    const params = typeof raw === "string" ? new URLSearchParams(raw) : raw;

    const req: Record<string, string> = {};
    for (const key of REQUIRED) {
        const v = params.get(key);
        if (!v || v.length > 2048) return null;
        req[key] = v;
    }
    for (const key of OPTIONAL) {
        const v = params.get(key);
        if (v && v.length <= 2048) req[key] = v;
    }

    let redirect: URL;
    try {
        redirect = new URL(req.redirect_uri);
    } catch {
        return null;
    }
    if (redirect.protocol !== "https:" || !MIRO_REDIRECT_HOSTS.includes(redirect.hostname)) return null;

    return req as MiroAuthRequest;
}

/** The cookie value: the request as a query string (cookie-safe, no JSON quoting). */
export const serializeAuthRequest = (req: MiroAuthRequest) => new URLSearchParams(req).toString();

/** Miro's redirect for someone who pressed Cancel (RFC 6749 §4.1.2.1). */
export function deniedRedirect(req: MiroAuthRequest) {
    const url = new URL(req.redirect_uri);
    url.searchParams.set("error", "access_denied");
    url.searchParams.set("state", req.state);
    return url.toString();
}

export const AUTH_REQUEST_COOKIE_OPTIONS = {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60, // an hour to get through the popup
};
