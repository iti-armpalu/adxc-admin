// lib/connect/server/state.ts — how far someone has got in the /connect popup.
// Server only: Route Handlers write it, pages read it for the step guard.
//
// Kept in a signed httpOnly cookie (HMAC-SHA256 with CONNECT_STATE_SECRET), so the browser can't
// claim a verified email or a status it wasn't given. In particular, Apply only opens for an
// email the server has checked with Stytch itself.

import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { AUTH_REQUEST_COOKIE, STATE_COOKIE, parseAuthRequest } from "../oauth";
import type { ConnectStatus, MiroAuthRequest } from "../types";

export type ConnectState = {
    /** The address the code went to (step 1 done). Not proof of anything until `status` is set. */
    email?: string;
    /** When the latest code was sent (ms), for the Resend cooldown and telling "expired" from "wrong". */
    sentAt?: number;
    /** Set only by the server once the email is verified (step 2 done). */
    status?: ConnectStatus;
    /** New only: the early-access form was sent, so Allow opens. Set by /api/connect/applied. */
    applied?: boolean;
};

export class ConnectConfigError extends Error {}

function secret() {
    const s = process.env.CONNECT_STATE_SECRET;
    if (!s) throw new ConnectConfigError("CONNECT_STATE_SECRET is not set (see .env.local).");
    return s;
}

const sign = (payload: string) => createHmac("sha256", secret()).update(payload).digest("base64url");

function decode(raw: string | undefined): ConnectState {
    if (!raw) return {};
    const [payload, sig] = raw.split(".");
    if (!payload || !sig) return {};
    const expected = Buffer.from(sign(payload));
    const given = Buffer.from(sig);
    if (expected.length !== given.length || !timingSafeEqual(expected, given)) return {};
    try {
        return JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as ConnectState;
    } catch {
        return {};
    }
}

export async function readState(): Promise<ConnectState> {
    return decode((await cookies()).get(STATE_COOKIE)?.value);
}

/** Route Handlers only (cookies can't be set while a page renders). */
export async function writeState(state: ConnectState) {
    const payload = Buffer.from(JSON.stringify(state)).toString("base64url");
    (await cookies()).set(STATE_COOKIE, `${payload}.${sign(payload)}`, {
        httpOnly: true,
        sameSite: "lax",
        secure: process.env.NODE_ENV === "production",
        path: "/",
        maxAge: 60 * 60,
    });
}

export async function clearState() {
    (await cookies()).delete(STATE_COOKIE);
}

export async function readAuthRequest(): Promise<MiroAuthRequest | null> {
    return parseAuthRequest((await cookies()).get(AUTH_REQUEST_COOKIE)?.value);
}
