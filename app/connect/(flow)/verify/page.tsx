// /connect/verify — step 2, Code.

import { CodeStep } from "@/components/connect/steps";
import { guardStep } from "@/lib/connect/server/guard";

export default async function ConnectVerifyPage() {
    const { state } = await guardStep("verify");
    return <CodeStep email={state.email!} sentAt={state.sentAt ?? 0} />;
}
