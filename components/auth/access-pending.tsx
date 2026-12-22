"use client";

// Signed in with Stytch, but the ADXC API refused this organisation (403). Two cases:
//   waiting: they've asked for early access and aren't approved yet (PENDING below).
//   otherwise: revoked, organisation closed, address already on another account… The API's own
//   message says which, so it leads.
// The action depends on whether the person has another organisation to try.

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useStytchB2BClient, useStytchMember, useStytchOrganization } from "@stytch/nextjs/b2b";
import { AuthCard, AuthShell } from "@/components/auth/auth-shell";
import { ScreenHeader } from "@/components/connect/shell";
import { Button } from "@/components/ui/button";

const PENDING = {
    title: "We're preparing your account",
    text: "We'll be in touch when your account is ready.",
};

const FALLBACK =
    "Your account doesn't have access to ADXC yet. ADXC is in closed beta, so new addresses need to be admitted. Ask your ADXC contact or your organisation's admin.";

/** Ends this session, back to sign-in: the org list, or a fresh email. */
export function useLeave() {
    const stytch = useStytchB2BClient();
    const router = useRouter();
    const [pending, setPending] = useState(false);

    async function leave() {
        setPending(true);
        try {
            await stytch.session.revoke();
        } finally {
            router.replace("/login");
        }
    }

    return { leave, pending };
}

export function AccessPending({ waiting = false, detail }: { waiting?: boolean; detail?: string | null }) {
    const stytch = useStytchB2BClient();
    const { member } = useStytchMember();
    const { organization } = useStytchOrganization();
    const { leave, pending } = useLeave();
    // null while checking; true if the person belongs to more than this one organisation.
    const [hasOtherOrgs, setHasOtherOrgs] = useState<boolean | null>(null);

    useEffect(() => {
        let cancelled = false;
        stytch.discovery.organizations
            .list()
            .then((res) => {
                const active = res.discovered_organizations.filter((d) => d.membership.type === "active_member");
                if (!cancelled) setHasOtherOrgs(active.length > 1);
            })
            .catch(() => !cancelled && setHasOtherOrgs(false));
        return () => {
            cancelled = true;
        };
    }, [stytch]);

    const other = hasOtherOrgs === true;

    const refusedTitle = other ? "You can't use this organisation yet" : "You don't have access to ADXC yet";

    return (
        <AuthShell>
            <AuthCard>
                <ScreenHeader title={waiting ? PENDING.title : refusedTitle}>
                    {waiting ? PENDING.text : detail || FALLBACK}
                </ScreenHeader>
                <div className="space-y-4">
                    {(member || organization) && (
                        <p className="text-xs text-muted-foreground">
                            Signed in as <span className="text-foreground">{member?.email_address ?? "—"}</span>
                            {organization && (
                                <>
                                    {" "}in <span className="text-foreground">{organization.organization_name}</span>
                                </>
                            )}
                        </p>
                    )}
                    {!waiting && hasOtherOrgs !== null && (
                        <p className="text-xs text-muted-foreground">
                            {other
                                ? "You belong to another organisation. Choose it instead."
                                : "If you have another work email with access, sign in with that instead."}
                        </p>
                    )}
                    <Button variant={waiting ? "outline" : "default"} className="rounded-xs" onClick={leave} disabled={pending || hasOtherOrgs === null}>
                        {pending ? "One moment…" : other ? "Choose another organisation" : "Use a different email"}
                    </Button>
                </div>
            </AuthCard>
        </AuthShell>
    );
}
