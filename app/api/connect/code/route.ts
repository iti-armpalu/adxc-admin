// POST /api/connect/code — step 1 done: remember which address the code went to.
// The code itself is sent by the browser through Stytch (same as /login); nothing here is
// proof the person owns the address. That comes in /api/connect/status.

import { isEmail } from "@/lib/connect/validate";
import { fail, failFrom } from "@/lib/connect/server/respond";
import { readAuthRequest, writeState } from "@/lib/connect/server/state";

export async function POST(request: Request) {
    if (!(await readAuthRequest())) return fail("missing-request", 400);
    const { email } = (await request.json().catch(() => ({}))) as { email?: unknown };
    if (typeof email !== "string" || !isEmail(email.trim())) return fail("unknown", 400);

    try {
        await writeState({ email: email.trim().toLowerCase(), sentAt: Date.now() });
        return new Response(null, { status: 204 });
    } catch (err) {
        return failFrom(err, "code");
    }
}
