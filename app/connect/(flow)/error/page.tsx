// /connect/error — reachable from any step; no guard.

import { ErrorStep } from "@/components/connect/steps";
import { isErrorReason } from "@/lib/connect/types";

export default async function ConnectErrorPage({
    searchParams,
}: {
    searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
    const { reason } = await searchParams;
    return <ErrorStep reason={isErrorReason(reason) ? reason : "unknown"} />;
}
