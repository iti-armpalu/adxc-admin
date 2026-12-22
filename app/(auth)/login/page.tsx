// app/(auth)/login/page.tsx — sign in with an email code (Stytch).

import { AuthShell } from "@/components/auth/auth-shell";
import { LoginBox } from "@/components/auth/login-box";
import { cookies } from "next/headers";
import { CONNECT_SSO_COOKIE, safeNext } from "@/lib/auth/config";

export const metadata = { title: "Sign in · ADXC" };

export default async function LoginPage({
    searchParams,
}: {
    searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
    const params = await searchParams;
    const asked = Array.isArray(params.next) ? params.next[0] : params.next;
    // SSO started from the Miro popup comes back here (the only return address Stytch allows),
    // so send it on into the popup flow.
    const fromConnect = !asked && (await cookies()).has(CONNECT_SSO_COOKIE);
    const next = safeNext(fromConnect ? "/connect/sso" : asked);

    return (
        <AuthShell>
            {/* The sign-in box, styled like the POC's sign-in window (login-box.css). Our
                heading and label show on the email step only: the CSS hides them once
                Stytch's code screen or organisation picker is up. */}
            <div className="adxc-signin rounded-xl border bg-card p-6 text-sm">
                <header className="adxc-signin-email-step mb-6 space-y-1.5">
                    <h1 className="text-h3">Sign in to ADXC</h1>
                    <p className="text-muted-foreground">
                        Enter your work email and we&apos;ll send you a sign-in code.
                    </p>
                </header>
                {/* Stytch keeps its own email label for screen readers only; this is the
                    visible one, hidden from screen readers so it isn't read twice. */}
                <span
                    className="adxc-signin-email-step mb-1.5 block font-medium leading-none text-foreground"
                    aria-hidden
                >
                    Work email
                </span>
                <LoginBox next={next} />
                {/* Terms line, as in the sign-in window: email step only, links open in a new tab
                    so the sign-in in progress stays put. */}
                <p className="adxc-signin-email-step mt-4 text-[0.8125rem] leading-[1.4] text-muted-foreground">
                    By continuing, you agree to ADXC&apos;s{" "}
                    <a
                        href="https://adxc.ai/legal/terms"
                        target="_blank"
                        rel="noopener"
                        className="underline underline-offset-2 hover:text-foreground"
                    >
                        Terms
                    </a>{" "}
                    and{" "}
                    <a
                        href="https://adxc.ai/legal/privacy"
                        target="_blank"
                        rel="noopener"
                        className="underline underline-offset-2 hover:text-foreground"
                    >
                        Privacy Notice
                    </a>
                    .
                </p>
            </div>
        </AuthShell>
    );
}
