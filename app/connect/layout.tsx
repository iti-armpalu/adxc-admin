// app/connect/layout.tsx — the Miro connect popup (app.adxc.ai/connect). Outside the panel's
// authenticated layout and its auth guard: most people here have no ADXC account yet.

import { Toaster } from "@/components/ui/sonner";

export const metadata = { title: "Connect ADXC to Miro" };

export default function ConnectLayout({ children }: { children: React.ReactNode }) {
    return (
        <>
            {children}
            <Toaster position="top-center" />
        </>
    );
}
