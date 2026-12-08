// lib/connect/steps.ts — the popup's routes and which one each person goes to next.

import type { ConnectErrorReason, ConnectStatus } from "./types";

export const STEP = {
    email: "/connect",
    verify: "/connect/verify",
    sso: "/connect/sso",
    setup: "/connect/setup",
    apply: "/connect/apply",
    applied: "/connect/applied",
    authorize: "/connect/authorize",
    error: "/connect/error",
} as const;

export const errorPath = (reason: ConnectErrorReason) => `${STEP.error}?reason=${reason}`;

/** After the code is verified: new → Set up your account, pending → Still on the list, active → Allow. */
export function stepAfterVerify(status: ConnectStatus) {
    if (status === "new") return STEP.setup;
    if (status === "pending") return STEP.applied;
    return STEP.authorize;
}

/** Legal and help links in the popup. */
export const LINKS = {
    terms: "https://www.adxc.ai/legal/terms",
    privacy: "https://www.adxc.ai/legal/privacy",
    support: "https://www.adxc.ai/contact",
};
