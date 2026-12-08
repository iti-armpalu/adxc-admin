"use client";

// components/connect/steps.tsx — the popup's steps: state and actions around the screens.
// All calls go through lib/connect (Stytch, then /api/connect/*). Nothing here is mocked.

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import { useStytchMember, useStytchMemberSession } from "@stytch/nextjs/b2b";
import { toast } from "sonner";
import { isEmail, companyFromEmail, validateApplication } from "@/lib/connect/validate";
import {
    authorize,
    CodeError,
    ConnectError,
    deny,
    sendCode,
    ssoAvailable,
    startOver,
    startSso,
    statusAfterSso,
    submitBetaApplication,
    verifyCode,
} from "@/lib/connect";
import { errorPath, STEP, stepAfterVerify } from "@/lib/connect/steps";
import { ERROR_MESSAGES, type BetaApplication, type BetaErrors, type ConnectErrorReason, type ConnectStatus } from "@/lib/connect/types";
import { ApplyForm, FIELD_ORDER, fieldId } from "./apply-form";
import {
    AuthorizeScreen,
    CodeScreen,
    EmailScreen,
    ErrorScreen,
    SetupScreen,
    SigningInScreen,
    type AuthorizePhase,
    type CodeProblem,
    type EmailProblem,
} from "./screens";

const RESEND_SECONDS = 60;

const reasonOf = (err: unknown): ConnectErrorReason => (err instanceof ConnectError ? err.reason : "unknown");

const noSubscribe = () => () => {};

// ── 1. Email ──────────────────────────────────────────────────────────────

export function EmailStep({ initialEmail = "" }: { initialEmail?: string }) {
    const router = useRouter();
    const inputRef = useRef<HTMLInputElement>(null);
    const [email, setEmail] = useState(initialEmail);
    const [problem, setProblem] = useState<EmailProblem | null>(null);
    const [sending, setSending] = useState<"code" | "sso" | null>(null);
    // Same rule as /login: SSO only where Stytch allows the return address. Known only in the browser.
    const showSso = useSyncExternalStore(noSubscribe, ssoAvailable, () => false);

    function checked() {
        const value = email.trim();
        if (isEmail(value)) return value;
        setProblem("invalid");
        inputRef.current?.focus();
        return null;
    }

    async function submit() {
        const value = checked();
        if (!value) return;
        setProblem(null);
        setSending("code");
        try {
            await sendCode(value);
            router.push(STEP.verify);
        } catch (err) {
            if (err instanceof ConnectError && err.reason !== "unknown") return router.replace(errorPath(err.reason));
            setProblem("failed");
            setSending(null);
        }
    }

    async function sso() {
        const value = checked();
        if (!value) return;
        setProblem(null);
        setSending("sso");
        try {
            if (!(await startSso(value))) {
                setProblem("no-sso");
                setSending(null);
            }
            // Otherwise the browser is on its way to the organisation's sign-in page.
        } catch {
            setProblem("failed");
            setSending(null);
        }
    }

    return (
        <EmailScreen
            email={email}
            problem={problem}
            sending={sending}
            showSso={showSso}
            inputRef={inputRef}
            onEmailChange={(v) => {
                setEmail(v);
                if (problem === "invalid") setProblem(null);
            }}
            onSubmit={submit}
            onSso={sso}
        />
    );
}

// ── 2. Code ───────────────────────────────────────────────────────────────

export function CodeStep({ email, sentAt: firstSentAt }: { email: string; sentAt: number }) {
    const router = useRouter();
    const [code, setCode] = useState("");
    const [problem, setProblem] = useState<CodeProblem | null>(null);
    const [verifying, setVerifying] = useState(false);
    const [resending, setResending] = useState(false);
    const [sentAt, setSentAt] = useState(firstSentAt);
    const [now, setNow] = useState(firstSentAt);

    useEffect(() => {
        const tick = setInterval(() => setNow(Date.now()), 1000);
        return () => clearInterval(tick);
    }, []);
    const cooldown = Math.max(0, Math.ceil(RESEND_SECONDS - (now - sentAt) / 1000));

    async function verify(value: string) {
        if (verifying) return;
        setVerifying(true);
        setProblem(null);
        try {
            const { status } = await verifyCode(email, value, sentAt);
            router.replace(stepAfterVerify(status));
        } catch (err) {
            if (err instanceof CodeError) {
                setProblem(err.problem);
                setCode("");
                setVerifying(false);
                return;
            }
            router.replace(errorPath(reasonOf(err)));
        }
    }

    async function resend() {
        setResending(true);
        try {
            await sendCode(email);
            const t = Date.now();
            setSentAt(t);
            setNow(t);
            setProblem(null);
            setCode("");
            toast.success("Code resent", { description: `Check ${email} for a new code.` });
        } catch {
            toast.error("We couldn't resend the code. Try again.");
        } finally {
            setResending(false);
        }
    }

    async function differentEmail() {
        await startOver().catch(() => undefined);
        router.replace(STEP.email);
    }

    return (
        <CodeScreen
            email={email}
            code={code}
            problem={problem}
            verifying={verifying}
            cooldown={cooldown}
            resending={resending}
            onCodeChange={(v) => {
                setCode(v);
                if (problem && problem !== "too-many") setProblem(null);
            }}
            onVerify={verify}
            onResend={resend}
            onDifferentEmail={differentEmail}
        />
    );
}

// ── After SSO ─────────────────────────────────────────────────────────────

export function SsoReturnStep() {
    const router = useRouter();
    const { session, isInitialized, fromCache } = useStytchMemberSession();
    const { member } = useStytchMember();
    const started = useRef(false);

    useEffect(() => {
        if (!isInitialized || fromCache || started.current) return;
        started.current = true;
        if (!session) {
            router.replace(errorPath("session"));
            return;
        }
        statusAfterSso(member?.email_address)
            .then(({ status }) => router.replace(stepAfterVerify(status)))
            .catch((err) => router.replace(errorPath(reasonOf(err))));
    }, [isInitialized, fromCache, session, member, router]);

    return <SigningInScreen />;
}

// ── 2b. Set up your account ───────────────────────────────────────────────

// TODO(rob): the organisation creation call his flow uses; and the decision on personal emails
// (Gmail etc.) and on emails whose domain already belongs to a company on ADXC.
export function SetupStep({ email }: { email: string }) {
    const router = useRouter();
    const [busy, setBusy] = useState(false);
    return (
        <SetupScreen
            email={email}
            busy={busy}
            onDifferentEmail={async () => {
                setBusy(true);
                await startOver().catch(() => undefined);
                router.replace(STEP.email);
            }}
        />
    );
}

// ── 3. Apply ──────────────────────────────────────────────────────────────

export function ApplyStep({ email }: { email: string }) {
    const router = useRouter();
    const [form, setForm] = useState<BetaApplication>(() => ({
        firstName: "",
        lastName: "",
        company: companyFromEmail(email),
        jobTitle: "",
        companySize: "",
        useCases: [],
        otherUseCase: "",
    }));
    const [errors, setErrors] = useState<BetaErrors>({});
    const [submitting, setSubmitting] = useState(false);

    function showErrors(next: BetaErrors) {
        setErrors(next);
        const first = FIELD_ORDER.find((f) => next[f]);
        // After React paints the error text, so aria-describedby resolves when focus lands.
        if (first) requestAnimationFrame(() => document.getElementById(fieldId(first))?.focus());
    }

    async function submit() {
        const found = validateApplication(form);
        if (Object.keys(found).length) return showErrors(found);
        setErrors({});
        setSubmitting(true);
        try {
            await submitBetaApplication(form); // the form isn't sent yet; see lib/connect
            router.replace(STEP.applied);
        } catch (err) {
            router.replace(errorPath(reasonOf(err)));
        }
    }

    return (
        <ApplyForm
            form={form}
            errors={errors}
            submitting={submitting}
            onChange={(next) => {
                setForm(next);
                // Clear an error once its field changes; the rest stay until the next submit.
                const cleared = { ...errors };
                for (const f of FIELD_ORDER) if (next[f as keyof BetaApplication] !== form[f as keyof BetaApplication]) delete cleared[f];
                setErrors(cleared);
            }}
            onSubmit={submit}
        />
    );
}

// ── 5. Allow ──────────────────────────────────────────────────────────────

export function AuthorizeStep({ email, status, redirectHost }: { email: string; status: ConnectStatus; redirectHost: string }) {
    const router = useRouter();
    const [phase, setPhase] = useState<AuthorizePhase>("idle");

    async function allow() {
        setPhase("allowing");
        try {
            window.location.assign(await authorize());
        } catch (err) {
            router.replace(errorPath(reasonOf(err)));
        }
    }

    async function cancel() {
        setPhase("cancelling");
        try {
            const redirectTo = await deny();
            setPhase("cancelled");
            window.location.assign(redirectTo);
        } catch (err) {
            router.replace(errorPath(reasonOf(err)));
        }
    }

    async function notYou() {
        setPhase("cancelling");
        await startOver({ signOut: true }).catch(() => undefined);
        router.replace(STEP.email);
    }

    return (
        <AuthorizeScreen
            email={email}
            status={status}
            redirectHost={redirectHost}
            phase={phase}
            onAllow={allow}
            onCancel={cancel}
            onNotYou={notYou}
        />
    );
}

// ── Error ─────────────────────────────────────────────────────────────────

export function ErrorStep({ reason }: { reason: ConnectErrorReason }) {
    const router = useRouter();
    const [retrying, setRetrying] = useState(false);
    return (
        <ErrorScreen
            message={ERROR_MESSAGES[reason]}
            canRetry={reason !== "missing-request" && reason !== "bad-request"}
            retrying={retrying}
            onRetry={async () => {
                setRetrying(true);
                await startOver().catch(() => undefined);
                router.replace(STEP.email);
            }}
        />
    );
}
