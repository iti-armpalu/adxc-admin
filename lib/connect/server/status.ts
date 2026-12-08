// lib/connect/server/status.ts — active or pending, for someone with a Stytch session.
//
// GET /v3/users/me, then GET /v3/org/{org_id}/members/me for the organisation the session
// reaches. members/me answers for any admitted member whatever their role, so a 403 there
// means "not admitted" rather than "not an admin". The org id comes from GET /v3/orgs, the
// only route that hands one out (Stytch's organisation id isn't necessarily ADXC's).

import { cookies } from "next/headers";
import { AdxcApiError, getMemberMe, getUserMe, listOrgs } from "@/lib/adxc/client";
import { JWT_COOKIE } from "@/lib/auth/config";
import type { ConnectStatus } from "../types";

const isForbidden = (err: unknown) => err instanceof AdxcApiError && err.status === 403;

export async function hasSession() {
    return (await cookies()).has(JWT_COOKIE);
}

// TODO(rob): switch to a status field on GET /v3/users/me if one is added, instead of reading 403s.
// TODO(rob): someone in several organisations is checked in the one their session names only.
export async function statusFromSession(): Promise<{ status: ConnectStatus; email?: string }> {
    let email: string | undefined;
    try {
        email = (await getUserMe()).email;
    } catch (err) {
        if (isForbidden(err)) return { status: "pending" }; // not admitted: every route answers 403
        throw err;
    }

    const { orgs } = await listOrgs();
    if (!orgs.length) return { status: "new", email };

    try {
        await getMemberMe(orgs[0].org_id);
        return { status: "active", email };
    } catch (err) {
        if (isForbidden(err)) return { status: "pending", email };
        throw err;
    }
}
