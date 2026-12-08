// components/connect/screens.tsx — the popup's screens, presentational only.
// The step components (steps.tsx) give them state and actions; /connect/preview renders
// each one in every state with no-op actions.

import Link from "next/link";
import { ArrowLeft, ArrowLeftRight, Check, Clock, Loader2 } from "lucide-react";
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

// ── 2b. Set up your account (no ADXC account yet) ─────────────────────────

export function SetupScreen({ email, busy, onDifferentEmail }: { email: string; busy: boolean; onDifferentEmail: () => void }) {
    return (
        <>
            <ScreenHeader title="Welcome to ADXC">
                <span className="text-foreground">{email}</span>{" "}
                doesn&apos;t have an ADXC account yet. Continue to set one up and apply for early access.
            </ScreenHeader>
            <Button asChild size="lg" className="h-10 w-full rounded-xs">
                <Link href={STEP.apply}>Continue</Link>
            </Button>
            <Button
                type="button"
                variant="link"
                className="mt-4 h-auto px-0 text-foreground-alt"
                onClick={onDifferentEmail}
                disabled={busy}
            >
                <ArrowLeft aria-hidden /> Use a different email
            </Button>
        </>
    );
}

// ── 4. You're (still) on the list ─────────────────────────────────────────

export function AppliedScreen({ email, variant }: { email: string; variant: "new" | "pending" }) {
    return (
        <div className="space-y-6">
            <div className="flex size-10 items-center justify-center rounded-full bg-brand-50 text-primary">
                <Check className="size-5" aria-hidden />
            </div>
            <ScreenHeader title={variant === "new" ? "You're on the list" : "You're still on the list"}>
                We&apos;ll email <span className="text-foreground">{email}</span>{" "}
                when your access is ready. Finish connecting now, and ADXC will answer as soon as you&apos;re in.
            </ScreenHeader>
            <Button asChild size="lg" className="h-10 w-full rounded-xs">
                <Link href={STEP.authorize}>Continue</Link>
            </Button>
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

/** What Miro can do once allowed, in Rob's words. */
const permissions = (email: string) => [
    {
        id: "allow-act",
        title: "Act as you on ADXC",
        items: [
            "Ask research questions and see what each answer would cost",
            "Buy answers, paid from your organisation's ADXC token balance",
            "See your token balance and download the files of answers you have bought",
        ],
    },
    { id: "allow-view", title: "View your account", items: ["Your profile and organisation", `Your email address (${email})`] },
    { id: "allow-stay", title: "Stay connected", items: ["Stay signed in without re-authorising each hour"] },
];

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
                {permissions(email).map((section) => (
                    <section key={section.id} className="space-y-1">
                        <p id={section.id} className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                            {section.title}
                        </p>
                        <ul aria-labelledby={section.id} className="divide-y divide-border border-y text-foreground-alt">
                            {section.items.map((item) => (
                                <li key={item} className="py-2">
                                    {item}
                                </li>
                            ))}
                        </ul>
                    </section>
                ))}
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
                        "Allow access"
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
