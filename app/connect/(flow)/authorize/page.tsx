// /connect/authorize — step 5, Allow Miro to use ADXC.

import { AuthorizeStep } from "@/components/connect/steps";
import { guardStep } from "@/lib/connect/server/guard";

export default async function ConnectAuthorizePage() {
    const { state, authRequest } = await guardStep("authorize");
    return (
        <AuthorizeStep
            email={state.email ?? ""}
            status={state.status!}
            redirectHost={new URL(authRequest.redirect_uri).host}
        />
    );
}
