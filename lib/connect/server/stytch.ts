// lib/connect/server/stytch.ts — check a Stytch intermediate session token server-side.
//
// After a code is verified for an email with no ADXC organisation, Stytch gives the browser
// an intermediate session token (about 10 minutes) instead of a session. Before we let that
// person apply, we ask Stytch's own API who the token belongs to, so the Apply form only
// ever gets an email Stytch has verified.
//
// Needs the project's backend credentials: STYTCH_PROJECT_ID and STYTCH_SECRET.

import { ConnectConfigError } from "./state";

type DiscoveredOrgs = {
    email_address: string;
    discovered_organizations: { membership: { type: string } }[];
};

/** Membership types that mean "already has an account in that organisation". */
const MEMBER_TYPES = new Set(["active_member", "invited_member", "pending_member"]);

function credentials() {
    const projectId = process.env.STYTCH_PROJECT_ID;
    const secret = process.env.STYTCH_SECRET;
    if (!projectId || !secret) throw new ConnectConfigError("STYTCH_PROJECT_ID / STYTCH_SECRET are not set.");
    const base = projectId.startsWith("project-test-") ? "https://test.stytch.com" : "https://api.stytch.com";
    return { base, auth: Buffer.from(`${projectId}:${secret}`).toString("base64") };
}

export class StytchTokenError extends Error {}

/** The verified email behind the token, and how many organisations it's already a member of. */
export async function verifyIntermediateSession(token: string): Promise<{ email: string; memberships: number }> {
    const { base, auth } = credentials();
    const res = await fetch(`${base}/v1/b2b/discovery/organizations`, {
        method: "POST",
        headers: { Authorization: `Basic ${auth}`, "Content-Type": "application/json" },
        body: JSON.stringify({ intermediate_session_token: token }),
        cache: "no-store",
    });
    if (res.status === 401 || res.status === 404) throw new StytchTokenError("Intermediate session not found or expired.");
    if (!res.ok) throw new Error(`Stytch discovery/organizations ${res.status}`);

    const body = (await res.json()) as DiscoveredOrgs;
    if (!body.email_address) throw new StytchTokenError("Stytch returned no email for this token.");
    return {
        email: body.email_address.toLowerCase(),
        memberships: body.discovered_organizations.filter((d) => MEMBER_TYPES.has(d.membership.type)).length,
    };
}
