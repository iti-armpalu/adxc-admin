// POST /api/connect/authorize — step 5, Allow: complete Miro's OAuth request.

import { fail } from "@/lib/connect/server/respond";
import { readAuthRequest, readState } from "@/lib/connect/server/state";

export async function POST() {
    const authRequest = await readAuthRequest();
    if (!authRequest) return fail("missing-request", 400);
    const state = await readState();
    if (!state.status) return fail("session", 401);

    // New applicants end at "You're on the list" and never reach Allow (see the step guard).
    if (state.status !== "active" && state.status !== "pending") return fail("unknown", 403);

    // TODO(rob): complete Miro's OAuth request with `authRequest` (client_id, redirect_uri, state,
    // code_challenge, scope) and the person's session, and return Miro's redirect URL carrying the
    // code. Waiting on how Miro's connection is set up in Stytch (Connected Apps?) or an ADXC endpoint.
    // Expected shape once it exists: `{ redirectTo: string }` with status 200.
    return fail("authorize-unavailable", 501);
}
