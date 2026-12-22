// config/nav.ts — the panel's tabs. Team is for org admins only.

export type NavItem = { label: string; href: string; adminOnly?: boolean };

export const NAV_ITEMS: NavItem[] = [
    { label: "Overview", href: "/" },
    { label: "Questions", href: "/questions" },
    // Realms hidden for launch: { label: "Realms", href: "/realms" } went here.
    { label: "Team", href: "/team", adminOnly: true },
];
