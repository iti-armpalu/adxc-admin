"use client";

// components/connect/apply-form.tsx — step 3, "Get early access". Presentational:
// the caller owns the values, errors and submit (see ApplyStep in steps.tsx).

import { Check, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { COMPANY_SIZES, USE_CASES, type BetaApplication, type BetaErrors, type BetaField, type UseCase } from "@/lib/connect/types";
import { cn } from "@/lib/utils";
import { ScreenHeader } from "./shell";

/** Form order, for moving focus to the first error. */
export const FIELD_ORDER: BetaField[] = ["firstName", "lastName", "company", "jobTitle", "companySize", "useCases", "otherUseCase"];
export const fieldId = (field: BetaField) => `apply-${field}`;

function FieldError({ field, errors }: { field: BetaField; errors: BetaErrors }) {
    if (!errors[field]) return null;
    return (
        <p id={`${fieldId(field)}-error`} className="text-xs text-destructive">
            {errors[field]}
        </p>
    );
}

const invalidProps = (field: BetaField, errors: BetaErrors) =>
    errors[field] ? { "aria-invalid": true as const, "aria-describedby": `${fieldId(field)}-error` } : {};

function TextField({
    field,
    label,
    value,
    errors,
    autoComplete,
    onChange,
}: {
    field: "firstName" | "lastName" | "company" | "jobTitle" | "otherUseCase";
    label: string;
    value: string;
    errors: BetaErrors;
    autoComplete?: string;
    onChange: (v: string) => void;
}) {
    return (
        <div className="space-y-1.5">
            <Label htmlFor={fieldId(field)}>{label}</Label>
            <Input
                id={fieldId(field)}
                value={value}
                autoComplete={autoComplete}
                onChange={(e) => onChange(e.target.value)}
                className="h-10 rounded-xs border-border"
                {...invalidProps(field, errors)}
            />
            <FieldError field={field} errors={errors} />
        </div>
    );
}

/** One use case as a toggle pill. Several can be on (aria-pressed), so it reads as a multi-select. */
function UseCasePill({
    useCase,
    index,
    selected,
    invalid,
    onToggle,
}: {
    useCase: UseCase;
    index: number;
    selected: boolean;
    invalid: boolean;
    onToggle: () => void;
}) {
    return (
        <button
            type="button"
            // The first pill carries the field's id, so focus lands on it when the group has an error.
            id={index === 0 ? fieldId("useCases") : undefined}
            aria-pressed={selected}
            aria-describedby={invalid ? `${fieldId("useCases")}-error` : undefined}
            onClick={onToggle}
            className={cn(
                "inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-sm transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
                selected
                    ? "border-primary bg-brand-50 text-primary"
                    : "border-border bg-card text-foreground-alt hover:bg-muted",
                invalid && !selected && "border-destructive",
            )}
        >
            {selected && <Check className="size-3.5" aria-hidden />}
            {useCase}
        </button>
    );
}

export function ApplyForm({
    form,
    errors,
    submitting,
    onChange,
    onSubmit,
}: {
    form: BetaApplication;
    errors: BetaErrors;
    submitting: boolean;
    onChange: (form: BetaApplication) => void;
    onSubmit: () => void;
}) {
    const set = <K extends keyof BetaApplication>(key: K, value: BetaApplication[K]) => onChange({ ...form, [key]: value });
    const toggle = (u: UseCase) =>
        set("useCases", form.useCases.includes(u) ? form.useCases.filter((x) => x !== u) : [...form.useCases, u]);

    return (
        <>
            {/* $500 offer: for Josh to review. */}
            <ScreenHeader title="Get early access">
                <span className="mb-1.5 block font-medium text-foreground">Get $500 free research tokens</span>
                ADXC is currently open to select customers. Enter your details below for early access. Selected users get
                free tokens.
            </ScreenHeader>
            <form
                noValidate
                className="space-y-4"
                onSubmit={(e) => {
                    e.preventDefault();
                    onSubmit();
                }}
            >
                <div className="grid grid-cols-2 gap-3">
                    <TextField field="firstName" label="First name" autoComplete="given-name" value={form.firstName} errors={errors} onChange={(v) => set("firstName", v)} />
                    <TextField field="lastName" label="Last name" autoComplete="family-name" value={form.lastName} errors={errors} onChange={(v) => set("lastName", v)} />
                </div>
                <TextField field="company" label="Company" autoComplete="organization" value={form.company} errors={errors} onChange={(v) => set("company", v)} />
                <div className="grid grid-cols-2 items-start gap-3">
                    <TextField field="jobTitle" label="Job title" autoComplete="organization-title" value={form.jobTitle} errors={errors} onChange={(v) => set("jobTitle", v)} />
                    <div className="space-y-1.5">
                        <Label htmlFor={fieldId("companySize")}>Company size</Label>
                        <Select value={form.companySize} onValueChange={(v) => set("companySize", v as BetaApplication["companySize"])}>
                            <SelectTrigger id={fieldId("companySize")} className="h-10 w-full rounded-xs border-border" {...invalidProps("companySize", errors)}>
                                <SelectValue placeholder="Choose a size" />
                            </SelectTrigger>
                            <SelectContent>
                                {COMPANY_SIZES.map((size) => (
                                    <SelectItem key={size} value={size}>
                                        {size} employees
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                        <FieldError field="companySize" errors={errors} />
                    </div>
                </div>

                <fieldset className="space-y-2" {...invalidProps("useCases", errors)}>
                    <legend className="mb-2 text-sm font-medium">What will you use ADXC for? <span className="font-normal text-muted-foreground">Choose all that apply.</span></legend>
                    <div className="flex flex-wrap gap-2">
                        {USE_CASES.map((u, i) => (
                            <UseCasePill
                                key={u}
                                useCase={u}
                                index={i}
                                selected={form.useCases.includes(u)}
                                invalid={Boolean(errors.useCases)}
                                onToggle={() => toggle(u)}
                            />
                        ))}
                    </div>
                    <FieldError field="useCases" errors={errors} />
                </fieldset>

                {form.useCases.includes("Something else") && (
                    <TextField field="otherUseCase" label="What else?" value={form.otherUseCase} errors={errors} onChange={(v) => set("otherUseCase", v)} />
                )}

                <Button type="submit" size="lg" className="h-10 w-full rounded-xs" disabled={submitting}>
                    {submitting ? (
                        <>
                            <Loader2 className="animate-spin" aria-hidden /> Sending…
                        </>
                    ) : (
                        "Request early access"
                    )}
                </Button>
            </form>
        </>
    );
}
