// lib/auth/config.ts — sign-in settings shared by the browser and the server.

/** How long a sign-in lasts before the person has to enter a new email code. Stytch's max is 10080 (7 days). */
export const SESSION_MINUTES = 1440;

/** Cookies the Stytch SDK writes on our own domain (SDK defaults). */
export const SESSION_COOKIE = "stytch_session"; // long-lived: "is someone signed in?"
export const JWT_COOKIE = "stytch_session_jwt"; // 5-minute pass sent to the ADXC API

/** Only allow redirects back into this app after sign-in. */
export function safeNext(next: string | null | undefined) {
    return next && next.startsWith("/") && !next.startsWith("//") && !next.startsWith("/login") ? next : "/";
}

/**
 * Sites where SSO is offered. SSO returns to `${origin}/login`, which Stytch must have on its
 * allowed list (https only in production). Rob has allowed only app.adxc.ai, so SSO is offered
 * there and nowhere else (not localhost, not the *.vercel.app address). Add an origin once Rob allows it.
 */
export const SSO_ORIGINS = ["https://app.adxc.ai"];

/** Where SSO sends people back to on this site, or null where SSO isn't offered. */
export function ssoReturnUrl(origin: string | null | undefined) {
    return origin && SSO_ORIGINS.includes(origin) ? `${origin}/login` : null;
}

/** Set by /connect before SSO starts, so /login sends the person back into the Miro popup flow. */
export const CONNECT_SSO_COOKIE = "adxc_connect_sso";
