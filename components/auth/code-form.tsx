"use client";

// components/auth/code-form.tsx — the 6-digit sign-in code: six cells (paste fills them all,
// the 6th digit submits), Verify, Resend with a cooldown, and "Use a different email".
// Presentational: the caller owns the state and the Stytch calls.

import { REGEXP_ONLY_DIGITS } from "input-otp";
import { ArrowLeft, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { InputOTP, InputOTPGroup, InputOTPSlot } from "@/components/ui/input-otp";
import { Label } from "@/components/ui/label";

export type CodeProblem = "wrong" | "expired" | "too-many" | "failed";

const PROBLEM_TEXT: Record<CodeProblem, string> = {
    wrong: "That code isn't right. Check the email and try again.",
    expired: "That code has expired. Send a new one.",
    "too-many": "Too many tries. Wait a few minutes, then send a new code.",
    failed: "We couldn't check the code. Try again.",
};

export const CODE_LENGTH = 6;

export function CodeForm({
    code,
    problem,
    verifying,
    cooldown,
    resending,
    inputRef,
    autoFocus = true,
    onCodeChange,
    onVerify,
    onResend,
    onDifferentEmail,
}: {
    code: string;
    problem: CodeProblem | null;
    verifying: boolean;
    /** Seconds until Resend is allowed again (0 = now). */
    cooldown: number;
    resending: boolean;
    inputRef?: React.Ref<HTMLInputElement>;
    autoFocus?: boolean;
    onCodeChange: (code: string) => void;
    onVerify: (code: string) => void;
    onResend: () => void;
    onDifferentEmail: () => void;
}) {
    const blocked = problem === "too-many";

    return (
        <form
            noValidate
            className="space-y-4"
            onSubmit={(e) => {
                e.preventDefault();
                if (code.length === CODE_LENGTH) onVerify(code);
            }}
        >
            <div className="space-y-1.5">
                <Label htmlFor="sign-in-code">Sign-in code</Label>
                <InputOTP
                    ref={inputRef}
                    id="sign-in-code"
                    maxLength={CODE_LENGTH}
                    pattern={REGEXP_ONLY_DIGITS}
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    autoFocus={autoFocus}
                    value={code}
                    onChange={onCodeChange}
                    onComplete={onVerify}
                    disabled={verifying || blocked}
                    aria-invalid={problem ? true : undefined}
                    aria-describedby={problem ? "sign-in-code-error" : undefined}
                    containerClassName="w-full"
                >
                    <InputOTPGroup className="w-full justify-between gap-2 has-aria-invalid:ring-0">
                        {Array.from({ length: CODE_LENGTH }, (_, i) => (
                            <InputOTPSlot
                                key={i}
                                index={i}
                                aria-invalid={problem ? true : undefined}
                                className="h-12 w-full max-w-12 rounded-xs border border-border text-lg first:rounded-l-xs last:rounded-r-xs"
                            />
                        ))}
                    </InputOTPGroup>
                </InputOTP>
                {problem && (
                    <p id="sign-in-code-error" role="alert" className="text-xs text-destructive">
                        {PROBLEM_TEXT[problem]}
                    </p>
                )}
            </div>

            <Button
                type="submit"
                size="lg"
                className="h-10 w-full rounded-xs"
                disabled={verifying || blocked || code.length < CODE_LENGTH}
            >
                {verifying ? (
                    <>
                        <Loader2 className="animate-spin" aria-hidden /> Verifying…
                    </>
                ) : (
                    "Verify"
                )}
            </Button>

            <div className="flex items-center justify-between text-sm">
                <Button
                    type="button"
                    variant="link"
                    className="h-auto px-0 text-foreground-alt"
                    onClick={onDifferentEmail}
                    disabled={verifying}
                >
                    <ArrowLeft aria-hidden /> Use a different email
                </Button>
                <Button
                    type="button"
                    variant="link"
                    className="h-auto px-0"
                    onClick={onResend}
                    disabled={verifying || resending || cooldown > 0}
                >
                    {cooldown > 0 ? `Resend code in ${cooldown} s` : resending ? "Sending…" : "Resend code"}
                </Button>
            </div>
        </form>
    );
}
