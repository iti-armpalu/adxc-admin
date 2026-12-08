// /connect/sso — back from SSO (via /login): finish signing in, then on to the right step.

import { SsoReturnStep } from "@/components/connect/steps";
import { guardStep } from "@/lib/connect/server/guard";

export default async function ConnectSsoPage() {
    await guardStep("sso");
    return <SsoReturnStep />;
}
