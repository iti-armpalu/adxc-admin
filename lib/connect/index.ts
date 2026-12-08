// lib/connect/index.ts — everything the /connect popup's screens call. Browser side.
//
// Sign-in uses the same Stytch project and calls as /login's box (Discovery flow, email code,
// SSO on app.adxc.ai, SESSION_MINUTES sessions), made directly so the popup can have its own
// screens. Status, the beta form, Allow and Cancel go through /api/connect/* on our server.

import type { CodeProblem } from "@/components/auth/code-form";
import { stytch } from "@/components/auth/stytch-provider";
import { CONNECT_SSO_COOKIE, SESSION_MINUTES, ssoReturnUrl } from "@/lib/auth/config";
import { isErrorReason, type BetaApplication, type ConnectErrorReason, type ConnectStatus } from "./types";

/** Minutes a code stays valid (Stytch's default; also how we tell "expired" from "wrong"). */
export const CODE_MINUTES = 10;

/** Membership types that mean an account already exists in that organisation. */
const MEMBER_TYPES = new Set(["active_member", "invited_member", "pending_member"]);

/** Ends the popup flow on the Error screen. */
export class ConnectError extends Error {
    constructor(public reason: ConnectErrorReason) {
        super(reason);
    }
}

/** A code that didn't work; the Code screen shows it in place. */
export class CodeError extends Error {
    constructor(public problem: CodeProblem) {
        super(problem);
    }
}

async function call<T>(path: string, body?: unknown): Promise<T> {
    const res = await fetch(path, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body ?? {}),
    });
    if (res.status === 204) return undefined as T;
    const data = (await res.json().catch(() => ({}))) as { reason?: unknown };
    if (res.ok) return data as T;
    throw new ConnectError(isErrorReason(data.reason) ? data.reason : "unknown");
}

// ── Step 1 ────────────────────────────────────────────────────────────────

/** Send a sign-in code. Stytch sends one to any address, with or without an account. */
export async function sendCode(email: string) {
    await stytch.otps.email.discovery.send({ email_address: email, discovery_expiration_minutes: CODE_MINUTES });
    await call("/api/connect/code", { email });
}

/**
 * SSO on /connect is off until Rob allows /connect as an SSO return address. Flip to true to bring
 * it back (it then follows /login's rule below). SSO on /login is unaffected.
 */
export const CONNECT_SSO_ENABLED = false;

/** SSO, as /login offers it: only where Stytch allows the return address. */
export const ssoAvailable = () =>
    CONNECT_SSO_ENABLED && typeof window !== "undefined" && Boolean(ssoReturnUrl(window.location.origin));

/**
 * Start SSO for this email's organisation. Returns false when it has no SSO connection.
 * SSO comes back to /login (the only address Stytch allows), which sends it on to /connect/sso.
 */
export async function startSso(email: string) {
    const returnTo = ssoReturnUrl(window.location.origin);
    if (!returnTo) return false;
    const { connections } = await stytch.sso.discoverConnections(email);
    if (!connections.length) return false;
    document.cookie = `${CONNECT_SSO_COOKIE}=1; path=/; max-age=900; samesite=lax; secure`;
    // TODO(rob): someone whose email has several SSO connections gets the first; /login shows a menu.
    await stytch.sso.start({
        connection_id: connections[0].connection_id,
        login_redirect_url: returnTo,
        signup_redirect_url: returnTo,
    });
    return true;
}

// ── Step 2 ────────────────────────────────────────────────────────────────

function codeProblem(err: unknown, sentAt: number): CodeProblem {
    const { error_type = "", status_code } = (err ?? {}) as { error_type?: string; status_code?: number };
    if (status_code === 429 || /too_many|rate_limit|locked/.test(error_type)) return "too-many";
    if (/expired/.test(error_type)) return "expired";
    if (/otp|code|passcode/.test(error_type)) {
        return Date.now() - sentAt > CODE_MINUTES * 60_000 ? "expired" : "wrong";
    }
    return "failed";
}

type StatusResult = { status: ConnectStatus; email: string };

/**
 * Check the code, then sort the person into new / pending / active.
 * Members get a Stytch session in their organisation (as /login would) and the ADXC API decides.
 * An email with no organisation gets no session; the server checks it with Stytch before Apply.
 */
export async function verifyCode(email: string, code: string, sentAt: number): Promise<StatusResult> {
    let res;
    try {
        res = await stytch.otps.email.discovery.authenticate({ email_address: email, code });
    } catch (err) {
        throw new CodeError(codeProblem(err, sentAt));
    }

    const orgs = res.discovered_organizations.filter((d) => MEMBER_TYPES.has(d.membership.type));
    // TODO(rob): no organisation picker in the popup yet; which organisation should Miro use?
    if (orgs.length > 1) throw new ConnectError("several-orgs");

    if (orgs.length === 1) {
        const session = await stytch.discovery.intermediateSessions.exchange({
            organization_id: orgs[0].organization.organization_id,
            session_duration_minutes: SESSION_MINUTES,
        });
        if (!session.member_authenticated) throw new ConnectError("mfa");
        return call<StatusResult>("/api/connect/status", { email });
    }

    return call<StatusResult>("/api/connect/status", {
        intermediateSessionToken: res.intermediate_session_token,
    });
}

/** After SSO: the session already exists, so only the status is left. */
export async function statusAfterSso(email: string | undefined) {
    document.cookie = `${CONNECT_SSO_COOKIE}=; path=/; max-age=0`;
    return call<StatusResult>("/api/connect/status", { email });
}

// ── Step 3 ────────────────────────────────────────────────────────────────

/** The beta form, once it has passed validation. Marks the person as applied so Allow opens; the form itself isn't sent yet. */
// TODO: wire up beta application submission (HubSpot setup lives in adxc-web)
export async function submitBetaApplication(form: BetaApplication) {
    void form;
    await call("/api/connect/applied");
}

// ── Step 5 ────────────────────────────────────────────────────────────────

/** Allow: complete Miro's request. Returns where to send the popup (Miro closes it). */
export async function authorize() {
    const { redirectTo } = await call<{ redirectTo: string }>("/api/connect/authorize");
    return redirectTo;
}

/** Cancel: tell Miro no. Returns where to send the popup. */
export async function deny() {
    const { redirectTo } = await call<{ redirectTo: string }>("/api/connect/deny");
    return redirectTo;
}

// ── Starting over ─────────────────────────────────────────────────────────

/** Forget the email and status (keeps Miro's request). With signOut, also end the Stytch session. */
export async function startOver({ signOut = false } = {}) {
    if (signOut) await stytch.session.revoke().catch(() => undefined);
    await call("/api/connect/reset");
}
