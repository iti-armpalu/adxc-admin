"use client";

// "Get early access": the sign-up form for someone signed in who hasn't asked to join yet.
// Copies the Miro sign-in window's form (adxc-poc …/frontend/src/EarlyAccess.tsx).
// Once sent, the page reloads: the panel if they were approved on the spot, else the pending page.

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useStytchB2BClient, useStytchMember } from "@stytch/nextjs/b2b";
import { submitEarlyAccess } from "@/app/(app)/actions";
import { useLeave } from "@/components/auth/access-pending";
import { AuthCard, AuthShell } from "@/components/auth/auth-shell";
import { ScreenHeader } from "@/components/connect/shell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
    earlyAccessErrors,
    FIELD_ORDER,
    SIZES,
    USES,
    type EarlyAccessField,
    type EarlyAccessForm,
} from "@/lib/auth/early-access";
import { companyFromEmail } from "@/lib/connect/validate";
import { cn } from "@/lib/utils";

/** How long "Account created" shows before the page moves on. */
const CREATED_PAUSE_MS = 1000;

type Errors = Partial<Record<EarlyAccessField, string>>;
const fieldId = (field: EarlyAccessField) => `early-access-${field}`;
const invalidProps = (field: EarlyAccessField, errors: Errors) =>
    errors[field] ? { "aria-invalid": true as const, "aria-describedby": `${fieldId(field)}-error` } : {};

export function EarlyAccess() {
    const stytch = useStytchB2BClient();
    const router = useRouter();
    const { member, isInitialized } = useStytchMember();
    const { leave, pending } = useLeave();

    // No member yet: usually Stytch is still confirming the session, so ask before sending anyone to
    // sign in. Leaving at once would bounce through /login and wipe the form.
    // Not while signing out (pending): that also clears the member, and asking could undo it.
    useEffect(() => {
        if (isInitialized && !member && !pending) stytch.session.authenticate().catch(() => router.replace("/login"));
    }, [isInitialized, member, pending, router, stytch]);

    return (
        <AuthShell>
            <AuthCard>
                {member ? (
                    <>
                        <Form email={member.email_address} name={member.name} />
                        {/* /login sends anyone with a session straight back here, so this is the way out. */}
                        <p className="mt-4 text-xs text-muted-foreground">
                            Creating an account for <span className="text-foreground">{member.email_address}</span> · Not you?{" "}
                            <button
                                type="button"
                                onClick={leave}
                                disabled={pending}
                                className="underline underline-offset-2 hover:text-foreground"
                            >
                                {pending ? "One moment…" : "Use a different email"}
                            </button>
                        </p>
                    </>
                ) : (
                    <p className="text-sm text-muted-foreground" role="status">
                        One moment…
                    </p>
                )}
            </AuthCard>
        </AuthShell>
    );
}

function Form({ email, name }: { email: string; name: string }) {
    const stytch = useStytchB2BClient();
    const guess = companyFromEmail(email);
    const [form, setForm] = useState<EarlyAccessForm>(() => {
        // Stytch holds one name, often empty: split at the first space.
        const [first, ...rest] = name.trim().split(/\s+/);
        return {
            firstName: first,
            lastName: rest.join(" "),
            company: guess,
            jobTitle: "",
            size: "",
            uses: [],
            other: null,
            optOut: false,
        };
    });
    const [status, setStatus] = useState<"idle" | "sending" | "created" | "failed">("idle");
    // Errors show from the first press of the button, then follow the values.
    const [tried, setTried] = useState(false);
    const errors = tried ? earlyAccessErrors(form) : {};
    const set = (change: Partial<EarlyAccessForm>) => setForm((f) => ({ ...f, ...change }));

    useEffect(() => {
        if (status !== "created") return;
        const t = setTimeout(() => window.location.reload(), CREATED_PAUSE_MS);
        return () => clearTimeout(t);
    }, [status]);

    async function submit() {
        setTried(true);
        const found = earlyAccessErrors(form);
        const first = FIELD_ORDER.find((f) => found[f]);
        if (first) {
            setStatus("idle");
            document.getElementById(fieldId(first))?.focus();
            return;
        }
        setStatus("sending");
        try {
            let result = await submitEarlyAccess(form);
            if (!result.ok && result.reason === "session") {
                await stytch.session.authenticate(); // writes a fresh pass to the cookie
                result = await submitEarlyAccess(form);
            }
            setStatus(result.ok ? "created" : "failed");
        } catch (err) {
            console.error("Early access request failed:", err);
            setStatus("failed");
        }
    }

    return (
        <>
            <ScreenHeader title="Get early access">
                ADXC is currently open to select customers. Create your own free account to register for early access.
            </ScreenHeader>
            <form
                noValidate
                className="space-y-4 text-sm"
                onSubmit={(e) => {
                    e.preventDefault();
                    void submit();
                }}
            >
                <div className="grid grid-cols-2 items-start gap-3">
                    <TextField field="firstName" label="First name" autoComplete="given-name" value={form.firstName} errors={errors} onChange={(firstName) => set({ firstName })} />
                    <TextField field="lastName" label="Last name" autoComplete="family-name" value={form.lastName} errors={errors} onChange={(lastName) => set({ lastName })} />
                </div>
                <TextField
                    field="company"
                    label="Company"
                    autoComplete="organization"
                    value={form.company}
                    errors={errors}
                    hint={guess !== "" && form.company === guess ? "from your email" : undefined}
                    onChange={(company) => set({ company })}
                />
                <div className="grid grid-cols-2 items-start gap-3">
                    <TextField field="jobTitle" label="Job title" autoComplete="organization-title" placeholder="Marketing Director" value={form.jobTitle} errors={errors} onChange={(jobTitle) => set({ jobTitle })} />
                    <div className="space-y-1.5">
                        <Label htmlFor={fieldId("size")}>Company size</Label>
                        <Select value={form.size} onValueChange={(size) => set({ size })}>
                            <SelectTrigger id={fieldId("size")} className="w-full bg-card data-[size=default]:h-10" {...invalidProps("size", errors)}>
                                <SelectValue placeholder="Select size" />
                            </SelectTrigger>
                            <SelectContent position="popper" className="rounded-xs">
                                {SIZES.map((size) => (
                                    <SelectItem key={size} value={size} className="rounded-xs py-2">
                                        {size}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                        <FieldError field="size" errors={errors} />
                    </div>
                </div>

                <fieldset aria-describedby={errors.uses ? `${fieldId("uses")}-error` : undefined}>
                    <legend className="mb-2 font-medium leading-none">What will you use ADXC for?</legend>
                    <div className="flex flex-wrap gap-1.5">
                        {USES.map((use, i) => (
                            <Pill
                                key={use}
                                // The first pill carries the group's id, so focus lands on it when nothing is chosen.
                                id={i === 0 ? fieldId("uses") : undefined}
                                pressed={form.uses.includes(use)}
                                onClick={() =>
                                    set({ uses: form.uses.includes(use) ? form.uses.filter((u) => u !== use) : [...form.uses, use] })
                                }
                            >
                                {use}
                            </Pill>
                        ))}
                        <Pill pressed={form.other !== null} onClick={() => set({ other: form.other === null ? "" : null })}>
                            Something else
                        </Pill>
                    </div>
                    <FieldError field="uses" errors={errors} />
                    {form.other !== null && (
                        <textarea
                            id={fieldId("other")}
                            aria-label="What else would you use it for?"
                            placeholder="What else would you use it for?"
                            rows={2}
                            autoFocus
                            value={form.other}
                            onChange={(e) => set({ other: e.target.value })}
                            className="mt-2 block w-full rounded-xs border border-border bg-card px-2.5 py-2 outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 aria-invalid:border-destructive aria-invalid:focus-visible:ring-destructive/20"
                            {...invalidProps("other", errors)}
                        />
                    )}
                    <FieldError field="other" errors={errors} />
                </fieldset>

                <label className="flex items-start gap-2">
                    <input
                        type="checkbox"
                        checked={form.optOut}
                        onChange={(e) => set({ optOut: e.target.checked })}
                        className="mt-0.5 size-4 shrink-0 accent-primary"
                    />
                    We&apos;ll occasionally send you tips, product updates and offers from ADXC. Tick here if you&apos;d rather not.
                </label>

                {status === "failed" && (
                    <p role="alert" className="rounded-xs bg-destructive-subtle px-3 py-2 text-[0.8125rem] text-destructive">
                        We couldn&apos;t create your account. Please try again.
                    </p>
                )}
                <Button
                    type="submit"
                    disabled={status === "sending" || status === "created"}
                    className={cn("h-10 w-full rounded-xs hover:bg-primary/80", status === "created" && "bg-success disabled:opacity-100")}
                >
                    {status === "created" ? "Account created" : status === "sending" ? "Sending…" : "Create account"}
                </Button>
            </form>
        </>
    );
}

function FieldError({ field, errors }: { field: EarlyAccessField; errors: Errors }) {
    if (!errors[field]) return null;
    return (
        <p id={`${fieldId(field)}-error`} className="mt-1.5 text-xs text-destructive">
            {errors[field]}
        </p>
    );
}

function TextField({
    field,
    label,
    value,
    errors,
    hint,
    onChange,
    ...input
}: {
    field: "firstName" | "lastName" | "company" | "jobTitle";
    label: string;
    value: string;
    errors: Errors;
    hint?: string;
    autoComplete?: string;
    placeholder?: string;
    onChange: (v: string) => void;
}) {
    return (
        <div className="space-y-1.5">
            <Label htmlFor={fieldId(field)}>{label}</Label>
            <div className="relative">
                <Input
                    id={fieldId(field)}
                    value={value}
                    onChange={(e) => onChange(e.target.value)}
                    className={cn("h-10 bg-card", hint && "pr-30")}
                    {...input}
                    {...invalidProps(field, errors)}
                />
                {hint && (
                    <span className="pointer-events-none absolute inset-y-0 right-2.5 flex items-center text-xs text-muted-foreground">
                        {hint}
                    </span>
                )}
            </div>
            <FieldError field={field} errors={errors} />
        </div>
    );
}

function Pill({ pressed, ...props }: { pressed: boolean } & React.ComponentProps<"button">) {
    return (
        <button
            type="button"
            aria-pressed={pressed}
            className={cn(
                "rounded-full border px-2.25 py-1.25 text-[0.8125rem] leading-[1.4] whitespace-nowrap outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
                pressed ? "border-primary bg-brand-50 text-brand-700" : "border-border bg-card text-foreground-alt hover:bg-muted",
            )}
            {...props}
        />
    );
}
