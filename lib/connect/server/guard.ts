// lib/connect/server/guard.ts — the popup's step guard. Each /connect page calls it first.
//
// No Miro request → Error. Otherwise each step opens only once the earlier ones are done,
// and anything else goes to the furthest step the person has reached.

import { redirect } from "next/navigation";
import { errorPath, STEP } from "../steps";
import type { MiroAuthRequest } from "../types";
import { ConnectConfigError, readAuthRequest, readState, type ConnectState } from "./state";

type Step = "email" | "verify" | "sso" | "setup" | "apply" | "applied" | "authorize";

const OPEN: Record<Step, (s: ConnectState) => boolean> = {
    email: () => true,
    sso: () => true,
    verify: (s) => Boolean(s.email) && !s.status,
    setup: (s) => s.status === "new" && !s.applied,
    apply: (s) => s.status === "new" && !s.applied,
    applied: (s) => (s.status === "new" && Boolean(s.applied)) || s.status === "pending",
    // Active, pending (403 on members/me), and new users once they've applied.
    authorize: (s) => s.status === "active" || s.status === "pending" || (s.status === "new" && Boolean(s.applied)),
};

function furthest(s: ConnectState) {
    if (!s.email) return STEP.email;
    if (!s.status) return STEP.verify;
    if (s.status === "new") return s.applied ? STEP.applied : STEP.setup;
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
