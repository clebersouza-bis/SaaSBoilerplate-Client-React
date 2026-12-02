# ELYON Client Context

Frontend for the ELYON SaaS platform focused on AI-assisted hotel operations.

## General Rules
- Preserve the existing product language and patterns unless a deliberate UX redesign is requested.
- Keep frontend contracts aligned with backend DTOs and endpoint behavior.
- Before changing billing, auth, tenant, or permission flows, verify the backend behavior in the sibling `ELYON` repo.

## Stack
- React
- Vite
- TypeScript
- TanStack Query
- Axios
- Tailwind
- Multi-language: EN, PT, ES

## Frontend Conventions
- Access token stays in memory, not localStorage.
- Refresh token is cookie-based.
- Backend communication is REST-based through shared API utilities.
- Permission checks rely on JWT permissions and backend policy alignment.
- Avoid hardcoded user-facing strings in feature pages that already participate in i18n.

## Architecture Notes
- Feature-oriented structure under `src/features/...`
- Shared API client under `src/lib/api`
- i18n locale files under `src/lib/i18n/locales`
- Query/mutation state handled with TanStack Query

## Auth / Tenant Rules
- Tenant context comes from authenticated backend flows and tenant switching.
- Frontend should not invent tenant context separate from backend auth state.
- Permission-driven UI must stay aligned with backend permission names.

## Billing Rules
- Billing UI must stay harmonized with backend billing lifecycle and onboarding rules.
- New tenants start in a local `trialing` state for 7 days.
- Active `trialing` must not block normal system usage.
- Trial expiration without Stripe subscription should be treated as billing attention / expired trial.
- Commercially, checkout CTA should remain visible during active trial to allow conversion.
- Email confirmation remains required before starting checkout.
- Canonical internal plan codes:
  - `core`
  - `autopilot`
  - `vision`
- Canonical internal billing cycles:
  - `monthly`
  - `yearly`
- UI may display annual wording, but payloads/contracts should normalize to `yearly`.
- Billing/payment access should rely on `billing.pay`.
- Do not use `User.HasRoleAdmin` as billing payment authority.
- Billing screens must not expose raw `priceId` values to end users.
- Prefer product/plan language over Stripe implementation details.

## Billing UX Notes
- Billing page should visually distinguish active trial from expired trial, even if backend status still says `trialing`.
- Billing page should expose clear status, access state, lifecycle controls, and billing history.
- Billing page is fully multilingual and should use locale keys instead of hardcoded strings.
- Billing history is intended to show invoices/events relevant to the tenant and improve operational visibility.

## Stripe / Checkout Notes
- Checkout success redirect is UX only.
- Final subscription synchronization depends on backend webhook processing.
- Frontend should read local backend billing state after checkout rather than assuming Stripe redirect alone completed synchronization.

## Integration Rules With Backend
- Any change in:
  - billing DTOs
  - onboarding status contract
  - lifecycle contract
  - auth payloads
  - permissions
  - tenant switching behavior
  must be checked against the backend before considering the work complete.

## Useful Validation Steps
- Frontend build:
  - `npm run build` (runs `tsc -b` then `vite build`)
- Lint: `npm run lint` (ESLint flat config, zero-warning policy - keep this passing, it was broken/no-op for a long time before being fixed)
- Env: copy `.env.example` to `.env.development` and set `VITE_API_URL` to point at the backend. Falls back to `https://localhost:7064/api` (dev) / `/api` (prod) if unset.
- Important areas to sanity check after billing/auth changes:
  - login flow
  - profile/email confirmation state
  - billing onboarding CTA visibility
  - billing status rendering
  - permissions-based billing controls
  - locale switching on billing screens

## i18n
- `en.json` / `es.json` / `pt.json` under `src/lib/i18n/locales` must stay in full key parity (same key set in all three). Verify with a flatten+diff before adding keys in only one locale.
- New shadcn components: use `npm run ui:add <name>` (`components.json` targets `src/styles/globals.css` - do not let it drift back to `src/index.css`, that path doesn't exist and isn't imported anywhere).

## Known Frontend/Backend Contract Gaps (as of 2026-09-09 audit)
- `src/features/customers/api/customers.api.ts`'s `addCustomerAddress`/`updateCustomerAddress`/`deleteCustomerAddress` call `POST/PUT/DELETE /customers/{id}/addresses/...`, but the backend's `CustomersController` does not expose routes for these (the `CustomerHandler` application-layer methods exist but are unrouted). The UI currently hides the corresponding buttons in `CustomerDetailsPage.tsx` rather than calling these. Wire the buttons back up once the backend routes exist.
- `POST /auth/register` returns an `ApiResponse<Result>` envelope (`{success, data: {success, errorCode, message, statusCode}}`) with no `userId`/`email`/`createdAt` fields. `RegisterUserResponse` in `src/types/auth.ts` was corrected to match this; no caller currently reads user fields off the response, but don't reintroduce that assumption without checking the backend again.

## Hotel Operations UI (added 2026-12-02)
- Feature folder: `src/features/operations` (api/, hooks/, stores/, utils/, components/{tickets,rooms,setup}).
- Routes: `/operations/tickets` (tickets.read), `/operations/rooms` (properties.read), `/operations/setup` (properties.read; menu shown with properties.update).
- Contracts mirror `ELYON/src/Application/DTOs/Operations/OperationsDtos.cs`; operations enums travel as strings (billing still uses ints - do not add a global converter assumption).
- Every operations endpoint is property-scoped (`/api/properties/{propertyId}/...`). The working property is resolved by `useCurrentProperty` and persisted per tenant in localStorage (`elyon.currentProperty`); `PropertyGate` handles loading / no-hotel states.
- Query keys start with `['ops', tenantId, propertyId, ...]`; mutations go through `useOpsMutation`, which invalidates scopes and shows the success toast. Error toasts come from the axios interceptor - do not add per-mutation error toasts.
- Ticket queue, room board and summaries refetch every 30s so several staff see each other's changes (no websockets yet).
- Ticket edits send `version` (xmin) for optimistic concurrency; a 409 means someone else changed it.
- Setup tabs reuse `CrudSection` + `EntityFormDialog` (field-driven); add new setup entities the same way.
- i18n: all strings under `operations.*` in en/pt/es (parity enforced).
