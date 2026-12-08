// POST /api/connect/reset — "Use a different email", "Not you?" and Try again: forget the
// email and status, keep Miro's request so the popup can start over at step 1.

import { clearState } from "@/lib/connect/server/state";

export async function POST() {
    await clearState();
    return new Response(null, { status: 204 });
}
