// app/(auth)/login/page.tsx — sign in with an email code (Stytch).
//
// Split layout from lg up (50/50): brand panel on the left — logo top, headline centred,
// data-partner strip at the bottom — and the form on the right. Below lg only the form shows.

import { LoginBox } from "@/components/auth/login-box";
import { BrandGlow } from "@/components/brand-glow";
import { cookies } from "next/headers";
import { CONNECT_SSO_COOKIE, safeNext } from "@/lib/auth/config";

export const metadata = { title: "Sign in · ADXC" };

// Monitoring/testing mode: copy avoids spend, credits and billing.
// Partner logos are the providers' own SVGs, shown in one neutral colour (see the filter below).
// `size` balances the wordmarks optically: QUID is chunky, so it sits a touch smaller.
const PARTNERS: { name: string; src: string; size: string }[] = [
    { name: "YouGov", src: "/yougov-logo.svg", size: "h-5" },
    { name: "Quid", src: "/quid-logo.svg", size: "h-4" },
    { name: "Serpstat", src: "/serpstat-logo-1.svg", size: "h-5" },
];

function Logo({ className }: { className?: string }) {
    return (
        // eslint-disable-next-line @next/next/no-img-element -- SVG: plain img by convention
        <img src="/adxc-logo-white-stacked.svg" alt="ADXC" width={21} height={24} className={className} />
    );
}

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
        <main className="grid min-h-screen lg:grid-cols-2">
            {/* Brand panel (lg+ only) */}
            <section className="relative isolate hidden flex-col overflow-hidden bg-brand-700 p-12 text-white lg:flex">
                <BrandGlow />
                {/* Logo with tagline; its plum/near-black fills are turned white for the dark panel. */}
                {/* eslint-disable-next-line @next/next/no-img-element -- SVG: plain img by convention */}
                <img
                    src="/adxc-logo-with-tagline.svg"
                    alt="ADXC"
                    width={771}
                    height={310}
                    className="h-auto w-40 brightness-0 invert"
                />

                {/* Centred in the space between logo and strip, so it lines up with the form. */}
                <div className="flex flex-1 items-center py-12">
                <div className="max-w-[480px] space-y-4">
                    <h2 className="text-h1 text-white">
                        <span className="block">Data you can rely on</span>
                        <span className="block">for big decisions</span>
                    </h2>
                    <p className="text-brand-100">Monitor queries, answers and activity across ADXC.</p>
                </div>
                </div>

                <div className="space-y-3">
                    <p className="text-caption uppercase text-brand-200">Answers from</p>
                    <ul className="flex flex-wrap items-center gap-x-8 gap-y-3">
                        {PARTNERS.map((p) => (
                            <li key={p.name}>
                                {/* brightness(0) invert(1) turns every colour in the file white, so the
                                    brand logos read as one neutral set on the plum panel. */}
                                {/* eslint-disable-next-line @next/next/no-img-element -- SVG: plain img by convention */}
                                <img src={p.src} alt={p.name} className={`${p.size} w-auto opacity-60 brightness-0 invert`} />
                            </li>
                        ))}
                        <li className="text-xs text-brand-200">More coming soon</li>
                    </ul>
                </div>
            </section>

            {/* Form */}
            <section className="flex items-center justify-center px-4 py-12">
                <div className="w-full max-w-[480px] space-y-8">
                    <div className="flex size-12 items-center justify-center bg-brand-700 lg:hidden">
                        <Logo className="w-7" />
                    </div>
                    <div className="space-y-3">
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
                        <p className="text-center text-xs text-muted-foreground">
                            Need access? Contact your ADXC account manager.
                        </p>
                    </div>
                </div>
            </section>
        </main>
    );
}
