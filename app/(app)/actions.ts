"use server";

import { AdxcApiError, isAuthError, requestEarlyAccess } from "@/lib/adxc/client";
import { earlyAccessDetails, type EarlyAccessForm } from "@/lib/auth/early-access";

/** Files the signed-in person's early access request. "session" means the 5-minute pass went stale. */
export async function submitEarlyAccess(form: EarlyAccessForm): Promise<{ ok: true } | { ok: false; reason: "session" | "failed" }> {
    try {
        await requestEarlyAccess(earlyAccessDetails(form));
        return { ok: true };
    } catch (err) {
        if (isAuthError(err)) return { ok: false, reason: "session" };
        console.error("Early access request failed:", err instanceof AdxcApiError ? err.status : err);
        return { ok: false, reason: "failed" };
    }
}
