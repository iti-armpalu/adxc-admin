// POST /api/connect/applied — step 3 done: a new user sent the early-access form, so Allow opens.

import { fail } from "@/lib/connect/server/respond";
import { readAuthRequest, readState, writeState } from "@/lib/connect/server/state";

export async function POST() {
    if (!(await readAuthRequest())) return fail("missing-request", 400);
    const state = await readState();
    if (state.status !== "new") return fail("session", 401);
    await writeState({ ...state, applied: true });
    return new Response(null, { status: 204 });
}
