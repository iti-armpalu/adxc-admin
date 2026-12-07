// POST /api/connect/deny — step 5, Cancel: tell Miro the person said no, and end the popup flow.

import { cookies } from "next/headers";
import { AUTH_REQUEST_COOKIE, deniedRedirect } from "@/lib/connect/oauth";
import { fail } from "@/lib/connect/server/respond";
import { clearState, readAuthRequest } from "@/lib/connect/server/state";

// TODO(rob): if Miro's connection runs through Stytch Connected Apps, Cancel should go through
// Stytch too (consent_granted: false) rather than redirecting to Miro directly.
export async function POST() {
    const authRequest = await readAuthRequest();
    if (!authRequest) return fail("missing-request", 400);
    await clearState();
    (await cookies()).delete(AUTH_REQUEST_COOKIE);
    return Response.json({ redirectTo: deniedRedirect(authRequest) });
}
