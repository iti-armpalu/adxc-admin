// components/connect/shell.tsx — the Miro popup's frame: ADXC wordmark and one card.
// No panel nav or sidebar. Also used by /connect/preview to show screens at fixed widths.

import { cn } from "@/lib/utils";

export function PopupShell({ children, className }: { children: React.ReactNode; className?: string }) {
    return (
        <div className={cn("flex min-h-full flex-col items-center gap-6 bg-neutral-50 px-4 py-8", className)}>
            {/* eslint-disable-next-line @next/next/no-img-element -- SVG: plain img by convention */}
            <img src="/adxc-logo-with-tagline.svg" alt="ADXC" width={771} height={310} className="h-auto w-24" />
            <main className="w-full max-w-[480px] flex-1">
                <div className="rounded-xl border bg-card p-6">{children}</div>
            </main>
        </div>
    );
}

/** Heading and one line of intro, the same on every screen. */
export function ScreenHeader({ title, children }: { title: string; children?: React.ReactNode }) {
    return (
        <header className="mb-6 space-y-1.5">
            <h1 className="text-h3">{title}</h1>
            {children && <p className="text-sm text-muted-foreground">{children}</p>}
        </header>
    );
}
