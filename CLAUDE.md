@AGENTS.md

# adxc-app: ADXC client admin panel

Live at app.adxc.ai (Vercel, deploys from `main`). I'm the only developer.

## What ADXC is
A pay-per-query data exchange that connects AI tools to premium consumer data providers (YouGov, Reddit, X, QUID, US Census and others). Users ask questions through AI agents (for example Miro Sidekick). ADXC routes each question to suppliers, quotes a price and shows a synthesised abstract, and charges only when the user approves the quote. Raw data is never exposed.

## What this panel is for
An oversight and control tool for client organisations: members and roles, realms, API keys, spend and credit balance, query history. **Nobody asks questions in the panel**; questions come from agents. The current goal is to show what the panel looks like on Rob's current endpoints, not a finished production product.

## Who uses it
Before building a screen, decide who is landing on it and what they need first:
- **Brand marketer:** wants answers fast; cares about queries run, their cost, and whether the data held up.
- **Agency strategist:** works across clients; cares about spend per client/realm, history per engagement, showing the work to clients.
- **Data provider:** supply-side; how their data is queried, revenue, which questions it answers well.
- **AI platform / developer:** API usage, query volume, integration health, output quality.
If a requirement is ambiguous, say which user type you designed for and why.

## Backend (Rob owns it)
- Source of truth: Rob's live docs. Guide: https://api.adxc.ai/docs · Endpoint reference: https://api.adxc.ai/docs/api-spec. Check them; don't trust old notes or memory.
- Use **v3** routes. v2 is deprecated.
- Auth is Stytch. Every call sends `Authorization: Bearer <Stytch session JWT>`. HTTP Basic auth was removed; don't use it.
- Sign-in: email codes everywhere, SSO only on app.adxc.ai.
- Next.js route handlers proxy calls server-side to `api.adxc.ai`.
- Use Rob's terms in the UI: **Realms** (not Projects), organisation, query, answer.
- Treat Rob's endpoints (not Stytch) as the source of truth for org members and roles.
- Never invent API fields or endpoints. If the screen needs data the API doesn't provide, show the UI with a `// TODO: needs Rob – <endpoint/field>` and realistic mock data from the central mock file.

## Design system
See the shared rules below. Dashboard UI uses shadcn/ui components and the sidebar layout.

## ADXC design system (shared rules)
- `globals.css` is the single source of truth for tokens. Full reference: ADXC-design-system.md in the ADXC shared drive (02 Design), synced from Figma.
- Stack: Next.js App Router, TypeScript, Tailwind CSS v4, shadcn/ui, lucide-react icons, Manrope via `--font-sans`.
- Use semantic tokens (`bg-primary`, `text-muted-foreground`, `text-foreground-alt`, `border-border` …). Never hard-code hex values, and never use Tailwind `gray-*`/`slate-*`; use the plum-tinted `neutral-*` scale.
- Primary brand colour is `--primary` / `brand-600` (#8F1E56). One primary action per view; everything else neutral.
- Headings: use semantic `<h1>`–`<h4>`; `globals.css` styles them. Don't add size or font-weight classes (`font-bold`, `font-semibold` …) to headings.
- Never use opacity modifiers on text (`text-foreground/80`); use `text-foreground-alt` instead.
- Radii: buttons/inputs/badges `rounded-xs` (2px), small containers `rounded-lg` (4px), cards/dialogs `rounded-xl` (6px, the default `--radius`), large panels 8–12px, avatars/pills `rounded-full`. Never 16px or more.
- Prefer borders over shadows; shadows only for floating layers.
- Author light mode first; dark mode comes from the `.dark` class.
- SVGs use a plain `<img>`, not `next/image`.
- Never call hooks inside `.map()`; extract a named component.
