// The popup frame for every step of the flow (not the preview, which draws its own frames).

import { PopupShell } from "@/components/connect/shell";

export default function FlowLayout({ children }: { children: React.ReactNode }) {
    return <PopupShell className="min-h-screen">{children}</PopupShell>;
}
