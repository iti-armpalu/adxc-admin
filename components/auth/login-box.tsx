"use client";

// Stytch's sign-in box, set up the way Rob specified:
//   Discovery flow · email code or SSO · sessions of SESSION_MINUTES · no "Create an organization" button.
// SSO sends people to their company's login (e.g. Google) and back to /login on this site,
// where the box finishes signing them in. Rob must allow that address as an SSO redirect URL.
// Themed with the ADXC design tokens. Once Stytch confirms a session, go to the panel.

import { useEffect, useMemo } from "react";
import { useRouter } from "next/navigation";
import { AuthFlowType, B2BProducts, StytchB2B, shadcnTheme, useStytchMemberSession } from "@stytch/nextjs/b2b";
import { SESSION_MINUTES, ssoReturnUrl } from "@/lib/auth/config";
import "./login-box.css";

const baseConfig = {
    authFlowType: AuthFlowType.Discovery,
    products: [B2BProducts.emailOtp],
    sessionOptions: { sessionDurationMinutes: SESSION_MINUTES },
    disableCreateOrganization: true,
    // An email with no organisation, invite or company to join gets its own, created at once: a new
    // sign-up. The panel then shows the early access form (app/(app)/layout.tsx).
    directCreateOrganizationForNoMembership: true,
    // Most people belong to one org: skip the picker for them.
    directLoginForSingleMembership: { status: true, ignoreInvites: false, ignoreJitProvisioning: false },
};

// The look of the POC's sign-in window (adxc-poc …/frontend, SIGN_IN_THEME): Manrope, our tokens,
// 2px radii, visible input borders and a brand button that only changes colour on hover.
// Layout that the theme can't reach (code boxes, link row, error state) is in login-box.css.
const presentation = {
    theme: {
        ...shadcnTheme, // reads --primary, --border, --muted-foreground… from globals.css
        "color-scheme": "light" as const,
        "font-family": "var(--font-sans)",
        "header-font": "var(--font-heading)",
        background: "var(--card)",
        foreground: "var(--foreground)",
        primary: "var(--primary)",
        "primary-foreground": "var(--primary-foreground)",
        "muted-foreground": "var(--muted-foreground)",
        // --input is white (it's the input fill in Figma), so borders use --border.
        input: "var(--border)",
        border: "var(--border)",
        destructive: "var(--destructive)",
        ring: "var(--ring)",
        // Primary at 80% on the white card. Colour only: nothing moves on hover.
        "primary-button-hover": "color-mix(in srgb, var(--primary) 80%, var(--card))",
        "transition-duration": "150ms",
        "rounded-base": "var(--radius-xs)",
        "button-radius": "var(--radius-xs)",
        "input-radius": "var(--radius-xs)",
        "container-radius": "0px",
        "container-border": "transparent",
        "container-width": "100%",
        shadow: "none",
    },
    // Our heading and intro sit above the box (login page), so Stytch's are hidden.
    options: { hideHeaderText: true },
};

// Our wording. {email}, {destination} and {timeRemaining} are filled in by Stytch.
// `button.goBack` is one string on every Stytch screen; this flow only reaches it from the
// code screen and the organisation picker, where "Use a different email" fits.
const strings = {
    "formField.email.label": "Work email",
    "formField.email.placeholder": "name@company.com",
    "button.continueWithEmail": "Continue",
    "passcode.title": "Check your email",
    "passcode.sentConfirmation": "Enter the 6-digit code we sent to <bold>{destination}</bold>.",
    "passcode.codeSent": "New code sent · Resend in {timeRemaining}s",
    "button.goBack": "← Use a different email",
    "organizationDiscovery.noOrgs.title": "No ADXC account for {email}",
    "organizationDiscovery.noOrgs.content":
        "Check the address is right. If it is, ask your organisation's admin to invite you to ADXC.",
};

export function LoginBox({ next }: { next: string }) {
    const router = useRouter();
    const { session, isInitialized, fromCache } = useStytchMemberSession();

    // SSO must return to this site (app.adxc.ai, the Vercel URL or localhost), not Stytch's default.
    const config = useMemo(() => {
        const returnTo = ssoReturnUrl(typeof window === "undefined" ? null : window.location.origin);
        if (!returnTo) return baseConfig; // email codes only (see SSO_ORIGINS)
        return {
            ...baseConfig,
            products: [B2BProducts.emailOtp, B2BProducts.sso],
            ssoOptions: { loginRedirectURL: returnTo, signupRedirectURL: returnTo },
        };
    }, []);

    useEffect(() => {
        // Wait for a confirmed (not cached) session so a stale cookie can't bounce us around.
        if (isInitialized && session && !fromCache) router.replace(next);
    }, [isInitialized, session, fromCache, next, router]);

    // The extra wrapper class lets login-box.css outrank Stytch's own styles, injected after ours.
    return (
        <div className="adxc-signin-stytch">
            <StytchB2B config={config} presentation={presentation} strings={strings} />
        </div>
    );
}
