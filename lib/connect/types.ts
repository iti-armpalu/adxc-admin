// lib/connect/types.ts — shapes shared by the /connect popup's browser code and its route handlers.

/** Where a person stands with ADXC once their email is verified. */
export type ConnectStatus = "new" | "pending" | "active";

/** Miro's OAuth authorize request, as it arrives on the first /connect URL. */
export type MiroAuthRequest = {
    client_id: string;
    redirect_uri: string;
    state: string;
    code_challenge: string;
    code_challenge_method?: string;
    scope?: string;
    response_type?: string;
};

export const COMPANY_SIZES = ["1–10", "11–50", "51–200", "201–1,000", "1,000+"] as const;
export type CompanySize = (typeof COMPANY_SIZES)[number];

export const USE_CASES = [
    "Audience research",
    "Category research",
    "Test propositions",
    "Competitor analysis",
    "Check assumptions",
    "Something else",
] as const;
export type UseCase = (typeof USE_CASES)[number];

export type BetaApplication = {
    firstName: string;
    lastName: string;
    company: string;
    jobTitle: string;
    companySize: CompanySize | "";
    useCases: UseCase[];
    otherUseCase: string;
};

export type BetaField = "firstName" | "lastName" | "company" | "jobTitle" | "companySize" | "useCases" | "otherUseCase";
export type BetaErrors = Partial<Record<BetaField, string>>;

/** Why the popup landed on /connect/error. Each has its own plain message (see ERROR_MESSAGES). */
export type ConnectErrorReason =
    | "missing-request"
    | "bad-request"
    | "several-orgs"
    | "mfa"
    | "authorize-unavailable"
    | "not-configured"
    | "session"
    | "unknown";

export const ERROR_MESSAGES: Record<ConnectErrorReason, string> = {
    "missing-request": "This page needs to be opened from Miro. Go back to Miro and click Connect on ADXC again.",
    "bad-request": "Miro's connection request wasn't valid. Go back to Miro and click Connect on ADXC again.",
    "several-orgs":
        "Your email belongs to more than one ADXC organisation, and connecting Miro to one of several isn't ready yet.",
    mfa: "Your organisation needs a second sign-in step, which connecting from Miro doesn't support yet.",
    "authorize-unavailable": "We can't finish connecting Miro to ADXC just yet. Please try again later.",
    "not-configured": "Connecting from Miro isn't switched on yet. Please try again later.",
    session: "Your sign-in has expired. Start again to get a new code.",
    unknown: "Something went wrong on our side. Please try again.",
};

export const isErrorReason = (v: unknown): v is ConnectErrorReason =>
    typeof v === "string" && Object.prototype.hasOwnProperty.call(ERROR_MESSAGES, v);
