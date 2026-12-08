// /connect/apply — step 3, Apply for early access. New, verified emails only.

import { ApplyStep } from "@/components/connect/steps";
import { guardStep } from "@/lib/connect/server/guard";

export default async function ConnectApplyPage() {
    const { state } = await guardStep("apply");
    return <ApplyStep email={state.email!} />;
}
