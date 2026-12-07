// lib/connect/server/guard.ts — the popup's step guard. Each /connect page calls it first.
//
// No Miro request → Error. Otherwise each step opens only once the earlier ones are done,
// and anything else goes to the furthest step the person has reached.

import { redirect } from "next/navigation";
import { errorPath, STEP } from "../steps";
import type { MiroAuthRequest } from "../types";
import { ConnectConfigError, readAuthRequest, readState, type ConnectState } from "./state";

type Step = "email" | "verify" | "sso" | "apply" | "applied" | "authorize";

const OPEN: Record<Step, (s: ConnectState) => boolean> = {
    email: () => true,
    sso: () => true,
    verify: (s) => Boolean(s.email) && !s.status,
    apply: (s) => s.status === "new",
    // New: the end of their flow. Pending: on the way to Allow.
    applied: (s) => s.status === "new" || s.status === "pending",
    // Only people with an ADXC account: active, or pending (403 on members/me). Never new applicants.
    authorize: (s) => s.status === "active" || s.status === "pending",
};

function furthest(s: ConnectState) {
    if (!s.email) return STEP.email;
    if (!s.status) return STEP.verify;
    if (s.status === "new") return STEP.apply;
    if (s.status === "pending") return STEP.applied;
    return STEP.authorize;
}

export async function guardStep(step: Step): Promise<{ state: ConnectState; authRequest: MiroAuthRequest }> {
    const authRequest = await readAuthRequest();
    if (!authRequest) redirect(errorPath("missing-request"));

    let state: ConnectState;
    try {
        state = await readState();
    } catch (err) {
        if (err instanceof ConnectConfigError) redirect(errorPath("not-configured"));
        throw err;
    }

    if (!OPEN[step](state)) redirect(furthest(state));
    return { state, authRequest };
}
