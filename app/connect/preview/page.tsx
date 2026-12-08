// /connect/preview — every popup screen in every state, at 480 px, for checking
// the design. Viewing only: not part of the flow, no calls are made. 404 in production.

import { notFound } from "next/navigation";
import { PreviewGallery } from "@/components/connect/preview-gallery";

export const metadata = { title: "Connect screens · preview" };

export default function ConnectPreviewPage() {
    if (process.env.NODE_ENV === "production") notFound();
    return <PreviewGallery />;
}
