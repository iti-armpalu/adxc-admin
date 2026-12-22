// components/auth/auth-shell.tsx — the frame around every sign-in step: login, early access, pending.
//
// Split layout from lg up (50/50): brand panel on the left (logo top, headline centred,
// data-partner strip at the bottom) and the step on the right. Below lg only the step shows,
// under a small logo.

import { BrandGlow } from "@/components/brand-glow";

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

export function AuthShell({ children }: { children: React.ReactNode }) {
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

            {/* The step */}
            <section className="flex items-center justify-center px-4 py-12">
                <div className="w-full max-w-[480px] space-y-8">
                    <div className="flex size-12 items-center justify-center bg-brand-700 lg:hidden">
                        <Logo className="w-7" />
                    </div>
                    {children}
                </div>
            </section>
        </main>
    );
}

/** The white card a step sits in, for the steps we draw ourselves. */
export function AuthCard({ children }: { children: React.ReactNode }) {
    return <div className="rounded-xl border bg-card p-6">{children}</div>;
}
