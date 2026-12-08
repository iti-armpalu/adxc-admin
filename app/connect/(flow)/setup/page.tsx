// /connect/setup — after the code, for an email with no ADXC account: Set up your account.

import { SetupStep } from "@/components/connect/steps";
import { guardStep } from "@/lib/connect/server/guard";

export default async function ConnectSetupPage() {
    const { state } = await guardStep("setup");
    return <SetupStep email={state.email!} />;
}
