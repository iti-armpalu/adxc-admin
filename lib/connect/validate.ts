// lib/connect/validate.ts — checks shared by the popup's forms and its route handlers.

import { COMPANY_SIZES, USE_CASES, type BetaApplication, type BetaErrors } from "./types";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
export const isEmail = (v: string) => v.length <= 254 && EMAIL.test(v);

const MAX = 100;

/** Field errors for the beta form; empty when it can be sent. */
export function validateApplication(form: BetaApplication): BetaErrors {
    const errors: BetaErrors = {};
    const required = (key: "firstName" | "lastName" | "company" | "jobTitle", label: string) => {
        const v = form[key].trim();
        if (!v) errors[key] = `Enter your ${label}.`;
        else if (v.length > MAX) errors[key] = `Keep it under ${MAX} characters.`;
    };
    required("firstName", "first name");
    required("lastName", "last name");
    required("company", "company");
    required("jobTitle", "job title");

    if (!COMPANY_SIZES.includes(form.companySize as (typeof COMPANY_SIZES)[number]))
        errors.companySize = "Choose your company size.";
    if (!form.useCases.length || !form.useCases.every((u) => USE_CASES.includes(u)))
        errors.useCases = "Choose at least one.";
    if (form.useCases.includes("Something else")) {
        const v = form.otherUseCase.trim();
        if (!v) errors.otherUseCase = "Tell us what else you'll use ADXC for.";
        else if (v.length > 200) errors.otherUseCase = "Keep it under 200 characters.";
    }
    return errors;
}

/** Personal-mail domains we don't turn into a company name. */
const PERSONAL = new Set([
    "gmail.com", "googlemail.com", "outlook.com", "hotmail.com", "hotmail.co.uk", "live.com", "yahoo.com",
    "yahoo.co.uk", "icloud.com", "me.com", "aol.com", "proton.me", "protonmail.com",
]);

/** "jo@acme-labs.co.uk" → "Acme Labs". Empty for personal addresses. The field stays editable. */
export function companyFromEmail(email: string) {
    const domain = email.split("@")[1]?.toLowerCase() ?? "";
    if (!domain || PERSONAL.has(domain)) return "";
    const name = domain.split(".")[0];
    return name
        .split(/[-_]/)
        .filter(Boolean)
        .map((w) => w[0].toUpperCase() + w.slice(1))
        .join(" ");
}
