# Frontend architecture

The frontend is organized by feature rather than around a single application component.

## VARIA Drive feature

`app/features/variatech/`

- `variatech-app.tsx` — orchestration, session loading and top-level state
- `client/api.ts` — browser API client and normalized errors
- `client/exports.ts` — PDF / Excel export services
- `hooks/use-modal.ts` — modal lifecycle behavior
- `lib/format.ts` — presentation formatting
- `lib/request-defaults.ts` — initial VFD request model
- `components/app-shell.tsx` — navigation, shell and reusable page chrome
- `components/entity-dashboard.tsx` — entity dashboard
- `components/admin-dashboard.tsx` — VARIATECH pilotage dashboard
- `components/requests-view.tsx` — searchable/filterable request listing
- `components/request-table.tsx` — request table, status and export controls
- `components/consolidation-view.tsx` — consolidated demand analysis
- `components/catalogue-view.tsx` — dynamic VARIATECH catalogue
- `components/request-wizard.tsx` — five-step VFD requirement form
- `components/request-panel.tsx` — request details and qualification
- `components/product-panel.tsx` — catalogue product details

## Public and authentication surfaces

- `app/components/company-logo.tsx` — shared, unmodified VARIATECH brand asset
- `app/components/landing-page.tsx` — public product landing page
- `app/components/public-catalogue.tsx` — client-side public catalogue exploration over server-sanitized data
- `app/catalogue/page.tsx` — dedicated public catalogue route; partner fields are removed server-side before serialization
- `app/components/sign-in-screen.tsx` — enterprise identity entry point
- `app/components/entity-signup-screen.tsx` — enterprise account signup with strong-password guidance
- `app/api/signup/route.ts` — exact-domain account creation and salted password derivation endpoint

## UI rule

The Entity portal exposes one primary request-creation CTA on desktop: the sidebar action. On mobile, the same action is available from the compact top bar because the desktop sidebar is not the main navigation surface.

## Design goals

- Keep domain logic out of page routes.
- Keep networking and document generation outside presentation components.
- Keep Entity and Admin responsibilities explicit.
- Avoid duplicating primary actions.
- Preserve the existing API contract and backend behavior while allowing individual screens to evolve independently.
