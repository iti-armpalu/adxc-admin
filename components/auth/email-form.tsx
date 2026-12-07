// components/auth/email-form.tsx — "Work email" + Continue, with SSO where it's offered.
// Presentational: the caller owns the state and the Stytch calls, so every state can be
// shown on its own (see /connect/preview).

import { Loader2, Lock } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export type EmailProblem = "invalid" | "failed" | "no-sso";

const PROBLEM_TEXT: Record<EmailProblem, string> = {
    invalid: "Enter a valid work email, like name@company.com.",
    failed: "We couldn't send a code. Check your connection and try again.",
    "no-sso": "Your organisation hasn't set up single sign-on with ADXC. Continue with a code instead.",
};

export function EmailForm({
    email,
    problem,
    sending,
    showSso,
    inputRef,
    onEmailChange,
    onSubmit,
    onSso,
    footnote,
}: {
    email: string;
    problem: EmailProblem | null;
    /** Which button is busy, if any. */
    sending: "code" | "sso" | null;
    showSso: boolean;
    inputRef?: React.Ref<HTMLInputElement>;
    onEmailChange: (email: string) => void;
    onSubmit: () => void;
    onSso: () => void;
    /** Shown under the button, e.g. the terms line. */
    footnote?: React.ReactNode;
}) {
    const invalid = problem === "invalid";
    const busy = sending !== null;

    return (
        <form
            noValidate
            className="space-y-4"
            onSubmit={(e) => {
                e.preventDefault();
                onSubmit();
            }}
        >
            {problem && problem !== "invalid" && (
                <Alert variant="destructive" className="rounded-lg">
                    <AlertDescription className="text-destructive">{PROBLEM_TEXT[problem]}</AlertDescription>
                </Alert>
            )}
            <div className="space-y-1.5">
                <Label htmlFor="work-email">Work email</Label>
                <Input
                    ref={inputRef}
                    id="work-email"
                    type="email"
                    inputMode="email"
                    autoComplete="email"
                    autoCapitalize="none"
                    spellCheck={false}
                    placeholder="name@company.com"
                    value={email}
                    onChange={(e) => onEmailChange(e.target.value)}
                    aria-invalid={invalid || undefined}
                    aria-describedby={invalid ? "work-email-error" : undefined}
                    className="h-10 rounded-xs border-border"
                />
                {invalid && (
                    <p id="work-email-error" className="text-xs text-destructive">
                        {PROBLEM_TEXT.invalid}
                    </p>
                )}
            </div>
            <Button type="submit" size="lg" className="h-10 w-full rounded-xs" disabled={busy}>
                {sending === "code" ? (
                    <>
                        <Loader2 className="animate-spin" aria-hidden /> Sending code…
                    </>
                ) : (
                    "Continue"
                )}
            </Button>
            {showSso && (
                <>
                    <div className="flex items-center gap-3 text-xs text-muted-foreground" aria-hidden>
                        <span className="h-px flex-1 bg-border" />
                        or
                        <span className="h-px flex-1 bg-border" />
                    </div>
                    <Button
                        type="button"
                        variant="outline"
                        size="lg"
                        className="h-10 w-full rounded-xs"
                        disabled={busy}
                        onClick={onSso}
                    >
                        {sending === "sso" ? <Loader2 className="animate-spin" aria-hidden /> : <Lock aria-hidden />}
                        Continue with SSO
                    </Button>
                </>
            )}
            {footnote}
        </form>
    );
}
