// POST /api/connect/status — step 2 done: decide new, pending or active, server-side.
//
// With an intermediate session token (an email that belongs to no organisation): check it with
// Stytch, so only a verified email is ever marked "new" and allowed to apply. Anyone without an
// ADXC account is "new". The token goes first, so a stale session from someone else in this
// browser can't speak for this email.
// With a Stytch session (an existing member, by code or SSO): ask the ADXC API.

import { fail, failFrom } from "@/lib/connect/server/respond";
import { readAuthRequest, readState, writeState } from "@/lib/connect/server/state";
import { hasSession, statusFromSession } from "@/lib/connect/server/status";
import { verifyIntermediateSession } from "@/lib/connect/server/stytch";
import { isEmail } from "@/lib/connect/validate";

type Body = { intermediateSessionToken?: unknown; email?: unknown };

export async function POST(request: Request) {
    if (!(await readAuthRequest())) return fail("missing-request", 400);
    const body = (await request.json().catch(() => ({}))) as Body;
    const state = await readState();

    try {
        if (typeof body.intermediateSessionToken === "string" && body.intermediateSessionToken) {
            const { email, memberships } = await verifyIntermediateSession(body.intermediateSessionToken);
            // Members get a session first (the browser exchanges the token); landing here with one is a bug.
            if (memberships > 0) return fail("unknown", 409);

            await writeState({ email, status: "new" });
            return Response.json({ status: "new", email });
        }

        if (await hasSession()) {
            const { status, email } = await statusFromSession();
            // A not-admitted person's email can't be read from the API (403); fall back to the one
            // the code went to, or, after SSO, the one Stytch's browser SDK holds. Display only.
            const shown = email ?? state.email ?? (typeof body.email === "string" && isEmail(body.email) ? body.email : "");
            await writeState({ email: shown.toLowerCase(), status });
            return Response.json({ status, email: shown });
        }

        return fail("session", 401);
    } catch (err) {
        return failFrom(err, "status");
    }
}
