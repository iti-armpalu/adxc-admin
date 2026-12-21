// lib/auth/early-access.ts — the early access form's options, checks and what it sends.
// Same as the Miro sign-in window (adxc-poc …/frontend/src/EarlyAccess.tsx): keep the two in step.

export const USES = ["Audience research", "Category research", "Test propositions", "Competitor analysis", "Check assumptions"];
export const SIZES = ["1–10", "11–50", "51–200", "201–1,000", "1,001–5,000", "More than 5,000"];

export type EarlyAccessForm = {
    firstName: string;
    lastName: string;
    company: string;
    jobTitle: string;
    size: string;
    uses: string[];
    /** The "Something else" text; null while that pill is off. */
    other: string | null;
    /** The marketing box: ticked means no marketing. */
    optOut: boolean;
};

export type EarlyAccessField = Exclude<keyof EarlyAccessForm, "optOut">;
/** Form order: the first wrong field takes focus. */
export const FIELD_ORDER: EarlyAccessField[] = ["firstName", "lastName", "company", "jobTitle", "size", "uses", "other"];

/** What is missing, as the message under each field. Empty when the form can be sent. */
export function earlyAccessErrors(v: EarlyAccessForm): Partial<Record<EarlyAccessField, string>> {
    const errors: Partial<Record<EarlyAccessField, string>> = {};
    if (!v.firstName.trim()) errors.firstName = "Enter your first name";
    if (!v.lastName.trim()) errors.lastName = "Enter your last name";
    if (!v.company.trim()) errors.company = "Enter your company";
    if (!v.jobTitle.trim()) errors.jobTitle = "Enter your job title";
    if (!v.size) errors.size = "Choose your company size";
    if (v.uses.length === 0 && v.other === null) errors.uses = "Choose at least one";
    if (v.other !== null && !v.other.trim()) errors.other = "Tell us what else you'd use it for";
    return errors;
}

/** The `details` POST /v3/beta-requests/mine takes: a flat object of strings. */
export function earlyAccessDetails(v: EarlyAccessForm): Record<string, string> {
    return {
        first_name: v.firstName.trim(),
        last_name: v.lastName.trim(),
        company: v.company.trim(),
        company_size: v.size,
        job_title: v.jobTitle.trim(),
        uses: v.uses.join("; "),
        updates: v.optOut ? "no" : "yes",
        // TODO: needs Rob – "admin_panel" in APP_NAMES (adxc-poc branch copy/marketing-opt-out).
        // Until that ships, HubSpot and Slack label these sign-ups "unknown_app".
        asked_from: "admin_panel",
        ...(v.other !== null && { other_use: v.other.trim() }),
    };
}
