// /connect — step 1, Email. Miro's request has already been stored by proxy.ts.

import { EmailStep } from "@/components/connect/steps";
import { guardStep } from "@/lib/connect/server/guard";

export default async function ConnectEmailPage() {
    const { state } = await guardStep("email");
    return <EmailStep initialEmail={state.email} />;
}
