// components/connect/screens.tsx — the popup's screens, presentational only.
// The step components (steps.tsx) give them state and actions; /connect/preview renders
// each one in every state with no-op actions.

import Link from "next/link";
import { ArrowLeftRight, Check, Clock, Loader2 } from "lucide-react";
import { CodeForm, type CodeProblem } from "@/components/auth/code-form";
import { EmailForm, type EmailProblem } from "@/components/auth/email-form";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { LINKS, STEP } from "@/lib/connect/steps";
import type { ConnectStatus } from "@/lib/connect/types";
import { ScreenHeader } from "./shell";

// ── 1. Email ──────────────────────────────────────────────────────────────

export function EmailScreen(props: React.ComponentProps<typeof EmailForm>) {
    return (
        <>
            <ScreenHeader title="Connect ADXC to Miro">Enter your work email and we&apos;ll send you a sign-in code.</ScreenHeader>
            <EmailForm
                {...props}
                footnote={
                    <p className="text-xs text-muted-foreground">
                        By continuing, you agree to ADXC&apos;s{" "}
                        <a href={LINKS.terms} target="_blank" rel="noreferrer" className="underline hover:text-foreground">
                            Terms
                        </a>{" "}
                        and{" "}
                        <a href={LINKS.privacy} target="_blank" rel="noreferrer" className="underline hover:text-foreground">
                            Privacy Policy
                        </a>
                        .
                    </p>
                }
            />
        </>
    );
}

// ── 2. Code ───────────────────────────────────────────────────────────────

export function CodeScreen({ email, ...props }: { email: string } & React.ComponentProps<typeof CodeForm>) {
    return (
        <>
            <ScreenHeader title="Check your email">
                Enter the 6-digit code we sent to <span className="text-foreground">{email}</span>
            </ScreenHeader>
            <CodeForm {...props} />
        </>
    );
}

// ── 4. You're on the list ─────────────────────────────────────────────────

export function AppliedScreen({ email, variant }: { email: string; variant: "new" | "pending" }) {
    return (
        <div className="space-y-6">
            <div className="flex size-10 items-center justify-center rounded-full bg-brand-50 text-primary">
                <Check className="size-5" aria-hidden />
            </div>
            {variant === "new" ? (
                // The flow ends here: a new applicant has no account to connect Miro to yet.
                <ScreenHeader title="You're on the list">
                    {/* $500 offer: for Josh to review. */}
                    We&apos;ll email <span className="text-foreground">{email}</span>{" "}
                    when your access is ready. If you&apos;re selected, your $500 in research tokens will be waiting in your
                    account. Once you&apos;re approved, click Connect on ADXC in Miro again. You can close this window.
                </ScreenHeader>
            ) : (
                <>
                    <ScreenHeader title="You're still on the list">
                        We&apos;ll email <span className="text-foreground">{email}</span>{" "}
                        when your access is ready. Until you&apos;re approved, ADXC in Miro won&apos;t be able to run
                        questions.
                    </ScreenHeader>
                    <Button asChild size="lg" className="h-10 w-full rounded-xs">
                        <Link href={STEP.authorize}>Continue to Miro</Link>
                    </Button>
                </>
            )}
        </div>
    );
}

// ── 5. Allow access ───────────────────────────────────────────────────────

export type AuthorizePhase = "idle" | "allowing" | "cancelling" | "cancelled";

function Marks() {
    return (
        <div className="mb-6 flex items-center gap-3" aria-hidden>
            <div className="flex size-12 items-center justify-center rounded-lg bg-brand-700">
                {/* eslint-disable-next-line @next/next/no-img-element -- SVG: plain img by convention */}
                <img src="/adxc-logo-white-stacked.svg" alt="" width={21} height={24} className="w-6" />
            </div>
            <ArrowLeftRight className="size-4 text-muted-foreground" />
            {/* TODO: needs Miro's official mark from their brand kit (Marketplace listing assets); text tile until then. */}
            <div className="flex size-12 items-center justify-center rounded-lg border bg-card text-sm font-medium">Miro</div>
        </div>
    );
}

export function AuthorizeScreen({
    email,
    status,
    redirectHost,
    phase,
    onAllow,
    onCancel,
    onNotYou,
}: {
    email: string;
    status: ConnectStatus;
    redirectHost: string;
    phase: AuthorizePhase;
    onAllow: () => void;
    onCancel: () => void;
    onNotYou: () => void;
}) {
    if (phase === "cancelled") {
        return (
            <>
                <Marks />
                <ScreenHeader title="Connection cancelled">
                    Miro won&apos;t have access to ADXC. Taking you back to Miro…
                </ScreenHeader>
            </>
        );
    }

    const busy = phase !== "idle";
    return (
        <>
            <Marks />
            <ScreenHeader title="Allow Miro to use ADXC" />
            <div className="space-y-4 text-sm">
                {status !== "active" && (
                    <Alert className="rounded-lg">
                        <Clock aria-hidden />
                        <AlertTitle>Your access isn&apos;t ready yet</AlertTitle>
                        <AlertDescription>
                            Miro will connect, but ADXC won&apos;t run any questions until your access is ready. We&apos;ll email
                            you.
                        </AlertDescription>
                    </Alert>
                )}
                <div className="space-y-1.5">
                    <p className="text-foreground">Miro will be able to:</p>
                    <ul className="list-disc space-y-1 pl-5 text-foreground-alt">
                        <li>Ask ADXC questions on your behalf</li>
                    </ul>
                </div>
                <p className="text-muted-foreground">
                    After you allow access, you&apos;ll go back to Miro at <span className="text-foreground">{redirectHost}</span>.
                </p>
            </div>
            <div className="mt-6 flex flex-col gap-2">
                <Button size="lg" className="h-10 w-full rounded-xs" onClick={onAllow} disabled={busy}>
                    {phase === "allowing" ? (
                        <>
                            <Loader2 className="animate-spin" aria-hidden /> Allowing…
                        </>
                    ) : (
                        "Allow"
                    )}
                </Button>
                <Button variant="outline" size="lg" className="h-10 w-full rounded-xs" onClick={onCancel} disabled={busy}>
                    {phase === "cancelling" ? <Loader2 className="animate-spin" aria-hidden /> : null}
                    Cancel
                </Button>
            </div>
            <p className="mt-4 text-center text-xs text-muted-foreground">
                Signed in as <span className="text-foreground">{email}</span> ·{" "}
                <Button variant="link" className="h-auto p-0 text-xs" onClick={onNotYou} disabled={busy}>
                    Not you?
                </Button>
            </p>
        </>
    );
}

// ── Error ─────────────────────────────────────────────────────────────────

export function ErrorScreen({
    message,
    canRetry,
    retrying,
    onRetry,
}: {
    message: string;
    /** False when starting again here can't help (the popup wasn't opened from Miro). */
    canRetry: boolean;
    retrying: boolean;
    onRetry: () => void;
}) {
    return (
        <>
            <ScreenHeader title="Something went wrong">{message}</ScreenHeader>
            {canRetry && (
                <Button size="lg" className="h-10 w-full rounded-xs" onClick={onRetry} disabled={retrying}>
                    {retrying && <Loader2 className="animate-spin" aria-hidden />}
                    Try again
                </Button>
            )}
            <p className="mt-4 text-center text-xs text-muted-foreground">
                Still stuck?{" "}
                <a href={LINKS.support} target="_blank" rel="noreferrer" className="underline hover:text-foreground">
                    Contact support
                </a>
            </p>
        </>
    );
}

// ── Waiting (SSO return) ──────────────────────────────────────────────────

export function SigningInScreen() {
    return (
        <div className="flex items-center gap-3 text-sm text-muted-foreground" role="status">
            <Loader2 className="size-4 animate-spin" aria-hidden /> Signing you in…
        </div>
    );
}

export type { CodeProblem, EmailProblem };
