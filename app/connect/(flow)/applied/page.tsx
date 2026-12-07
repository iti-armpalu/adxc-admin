// /connect/applied — step 4, You're (still) on the list.

import { AppliedScreen } from "@/components/connect/screens";
import { guardStep } from "@/lib/connect/server/guard";

export default async function ConnectAppliedPage() {
    const { state } = await guardStep("applied");
    // New → "You're on the list" (end of their flow); pending (has an account, not admitted) → "still".
    const variant = state.status === "new" ? "new" : "pending";
    return <AppliedScreen email={state.email ?? ""} variant={variant} />;
}
