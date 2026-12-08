// lib/connect/server/respond.ts — how the /api/connect route handlers answer and fail.

import { AdxcApiError } from "@/lib/adxc/client";
import type { ConnectErrorReason } from "../types";
import { ConnectConfigError } from "./state";
import { StytchTokenError } from "./stytch";

/** A failure the popup turns into a state or the Error screen. */
export const fail = (reason: ConnectErrorReason, status: number) => Response.json({ reason }, { status });

/** Map anything thrown inside a handler to a reason, logging what isn't expected. */
export function failFrom(err: unknown, where: string) {
    if (err instanceof ConnectConfigError) {
        console.error(`[connect] ${where}: ${err.message}`);
        return fail("not-configured", 503);
    }
    if (err instanceof StytchTokenError || (err instanceof AdxcApiError && err.status === 401)) return fail("session", 401);
    console.error(`[connect] ${where}:`, err);
    return fail("unknown", 502);
}
