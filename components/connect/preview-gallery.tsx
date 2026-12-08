"use client";

// components/connect/preview-gallery.tsx — /connect/preview's content (dev only).
// A flow map: one row per path, screens left to right in 480 px frames, scrolling sideways.
// Renders the presentational screens with fixed states and no-op actions; no calls are made.

import { ArrowRight } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { CONNECT_SSO_ENABLED } from "@/lib/connect";
import { validateApplication } from "@/lib/connect/validate";
import { ERROR_MESSAGES, type BetaApplication } from "@/lib/connect/types";
import { ApplyForm } from "./apply-form";
import { AppliedScreen, AuthorizeScreen, CodeScreen, EmailScreen, ErrorScreen, SetupScreen, SigningInScreen } from "./screens";
import { PopupShell } from "./shell";

const noop = () => {};
const EMAIL = "sam.taylor@northwind.co.uk";
const WIDTH = 480;

const emptyForm: BetaApplication = {
    firstName: "",
    lastName: "",
    company: "Northwind",
    jobTitle: "",
    companySize: "",
    useCases: [],
    otherUseCase: "",
};
const filledForm: BetaApplication = {
    firstName: "Sam",
    lastName: "Taylor",
    company: "Northwind",
    jobTitle: "Brand Manager",
    companySize: "201–1,000",
    useCases: ["Audience research", "Something else"],
    otherUseCase: "Pricing research",
};
const invalidForm: BetaApplication = { ...emptyForm, useCases: ["Something else"] };

const email = (p: Partial<React.ComponentProps<typeof EmailScreen>>) => (
    <EmailScreen
        email={EMAIL}
        problem={null}
        sending={null}
        showSso={CONNECT_SSO_ENABLED}
        onEmailChange={noop}
        onSubmit={noop}
        onSso={noop}
        {...p}
    />
);
const code = (p: Partial<React.ComponentProps<typeof CodeScreen>>) => (
    <CodeScreen
        email={EMAIL}
        code=""
        problem={null}
        verifying={false}
        cooldown={42}
        resending={false}
        onCodeChange={noop}
        onVerify={noop}
        onResend={noop}
        onDifferentEmail={noop}
        autoFocus={false}
        {...p}
    />
);
const apply = (p: Partial<React.ComponentProps<typeof ApplyForm>>) => (
    <ApplyForm form={filledForm} errors={{}} submitting={false} onChange={noop} onSubmit={noop} {...p} />
);
const allow = (p: Partial<React.ComponentProps<typeof AuthorizeScreen>>) => (
    <AuthorizeScreen
        email={EMAIL}
        status="active"
        redirectHost="integrations.miro.com"
        phase="idle"
        onAllow={noop}
        onCancel={noop}
        onNotYou={noop}
        {...p}
    />
);
const error = (reason: keyof typeof ERROR_MESSAGES, canRetry = true) => (
    <ErrorScreen message={ERROR_MESSAGES[reason]} canRetry={canRetry} retrying={false} onRetry={noop} />
);

type Screen = { label: string; node: React.ReactNode };
type Row = { title: string; note: string; screens: Screen[]; path: boolean };

const ROWS: Row[] = [
    {
        title: "Existing user",
        note: "Has an ADXC account and is admitted.",
        path: true,
        screens: [
            { label: "1 · Email", node: email({}) },
            { label: "2 · Code", node: code({}) },
            { label: "5 · Allow", node: allow({}) },
        ],
    },
    {
        title: "New applicant",
        note: "No ADXC account. Sets up an account, applies, and can finish connecting straight away. Request early access creates a HubSpot contact and sends a Slack message to notify the team (not wired up yet: submitBetaApplication is a stub).",
        path: true,
        screens: [
            { label: "1 · Email", node: email({}) },
            { label: "2 · Code", node: code({}) },
            { label: "2b · Set up your account", node: <SetupScreen email={EMAIL} busy={false} onDifferentEmail={noop} /> },
            { label: "3 · Request early access", node: apply({ form: { ...emptyForm } }) },
            { label: "4 · You're on the list", node: <AppliedScreen email={EMAIL} variant="new" /> },
            { label: "5 · Allow (not admitted)", node: allow({ status: "new" }) },
        ],
    },
    {
        title: "Pending",
        note: "Has an ADXC account but isn't admitted yet (403 on members/me).",
        path: true,
        screens: [
            { label: "1 · Email", node: email({}) },
            { label: "2 · Code", node: code({}) },
            { label: "4 · Still on the list", node: <AppliedScreen email={EMAIL} variant="pending" /> },
            { label: "5 · Allow (not admitted)", node: allow({ status: "pending" }) },
        ],
    },
    {
        title: "States and errors",
        note: "Every other state, in step order.",
        path: false,
        screens: [
            { label: "Email · invalid", node: email({ email: "sam.taylor@", problem: "invalid" }) },
            { label: "Email · sending", node: email({ sending: "code" }) },
            { label: "Email · send failed", node: email({ problem: "failed" }) },
            // SSO is hidden on /connect for now (CONNECT_SSO_ENABLED); these show once it's back.
            ...(CONNECT_SSO_ENABLED
                ? [
                      { label: "Email · no SSO for this email", node: email({ problem: "no-sso" }) },
                      { label: "Back from SSO", node: <SigningInScreen /> },
                  ]
                : []),
            { label: "Code · verifying", node: code({ code: "482913", verifying: true, cooldown: 30 }) },
            { label: "Code · wrong", node: code({ problem: "wrong", cooldown: 0 }) },
            { label: "Code · expired", node: code({ problem: "expired", cooldown: 0 }) },
            { label: "Code · too many attempts", node: code({ problem: "too-many", cooldown: 0 }) },
            {
                label: "Code · resent (toast)",
                node: (
                    <>
                        {code({ cooldown: 60 })}
                        <Button
                            variant="outline"
                            size="sm"
                            className="mt-4 rounded-xs"
                            onClick={() => toast.success("Code resent", { description: `Check ${EMAIL} for a new code.` })}
                        >
                            Show the toast
                        </Button>
                    </>
                ),
            },
            { label: "Request access · errors", node: apply({ form: invalidForm, errors: validateApplication(invalidForm) }) },
            { label: "Request access · sending", node: apply({ submitting: true }) },
            { label: "Allow · allowing", node: allow({ phase: "allowing" }) },
            { label: "Allow · cancelled", node: allow({ phase: "cancelled" }) },
            { label: "Error", node: error("unknown") },
            { label: "Error · not opened from Miro", node: error("missing-request", false) },
        ],
    },
];

function Frame({ screen }: { screen: Screen }) {
    return (
        <div className="shrink-0 space-y-2" style={{ width: WIDTH }}>
            <p className="text-caption uppercase text-muted-foreground">{screen.label}</p>
            <div className="overflow-hidden rounded-lg border">
                <PopupShell>{screen.node}</PopupShell>
            </div>
        </div>
    );
}

export function PreviewGallery() {
    return (
        // The page itself scrolls sideways (w-max), so rows are never clipped inside their own scroll boxes.
        <div className="w-max min-w-full space-y-12 bg-background py-8">
            <header className="max-w-2xl space-y-1 px-8">
                <h1 className="text-h3">Miro connect: flow map</h1>
                <p className="text-sm text-muted-foreground">
                    Dev only. One row per path, screens left to right at 480 px. Scroll the page sideways to follow a row. Buttons
                    do nothing here.
                </p>
            </header>
            {ROWS.map((row) => (
                <section key={row.title} className="space-y-4">
                    <div className="max-w-2xl space-y-1 px-8">
                        <h2 className="text-h4">{row.title}</h2>
                        <p className="text-sm text-muted-foreground">{row.note}</p>
                    </div>
                    <div className="flex items-start gap-4 px-8">
                        {row.screens.map((screen, i) => (
                            <div key={screen.label} className="flex shrink-0 items-start gap-4">
                                {row.path && i > 0 && (
                                    <ArrowRight className="mt-48 size-5 shrink-0 text-muted-foreground" aria-hidden />
                                )}
                                <Frame screen={screen} />
                            </div>
                        ))}
                    </div>
                </section>
            ))}
        </div>
    );
}
