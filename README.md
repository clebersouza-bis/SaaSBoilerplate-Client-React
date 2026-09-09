# ELYON Client

Frontend boilerplate/foundation for ELYON-style SaaS products. Built with React, TypeScript, and Vite, wired for a REST backend that follows the ELYON auth/billing/permission conventions described in [`AI_CONTEXT.md`](./AI_CONTEXT.md).

This repo is meant to be forked/copied as a starting point for new frontends, so keep it in a state you'd be happy to build on.

## Stack

- [React 18](https://react.dev/) + [TypeScript](https://www.typescriptlang.org/)
- [Vite](https://vitejs.dev/) for dev server and build
- [TanStack Router](https://tanstack.com/router) + [TanStack Query](https://tanstack.com/query) for routing and server state
- [Axios](https://axios-http.com/) for HTTP, with interceptor-based auth refresh and a shared error-parsing layer
- [Tailwind CSS](https://tailwindcss.com/) + [shadcn/ui](https://ui.shadcn.com/) (Radix primitives) for the component kit
- [react-i18next](https://react.i18next.com/) with `en` / `es` / `pt` locales
- [Zustand](https://zustand-demo.pmnd.rs/) for auth/session state
- [React Hook Form](https://react-hook-form.com/) + [Zod](https://zod.dev/) for forms and validation

## Getting started

```bash
npm install
cp .env.example .env.development   # set VITE_API_URL to your backend
npm run dev
```

The dev server runs on Vite's default port. The backend base URL is read from `VITE_API_URL`; see `.env.example`.

## Scripts

| Script | Purpose |
| --- | --- |
| `npm run dev` | Start the Vite dev server |
| `npm run build` | Type-check (`tsc -b`) then build for production |
| `npm run lint` | Run ESLint (flat config, zero-warning policy) |
| `npm run preview` | Preview a production build locally |
| `npm run ui:add` | Add a new shadcn/ui component (`npx shadcn add <component>`) |

## Project structure

```
src/
  app/            App shell: providers, router, root component
  components/     Shared UI: shadcn primitives (ui/), layout, modals, providers
  features/       Feature-oriented modules (auth, billing, customers, settings, ...)
    <feature>/
      api/        Axios calls + DTO types for this feature
      components/ Feature UI
      hooks/      Feature-scoped React Query hooks
      stores/     Feature-scoped Zustand stores (if any)
  hooks/          App-wide hooks (toast, permission errors, translation helper)
  lib/            Cross-cutting infrastructure: API client, i18n, theme, utils
  types/          Shared cross-feature TypeScript types
```

## Conventions

Full conventions and backend integration rules live in [`AI_CONTEXT.md`](./AI_CONTEXT.md) — read it before touching auth, billing, tenant, or permission code. Highlights:

- Access token lives in memory only (never `localStorage`); refresh token is an httpOnly cookie managed by the backend.
- Permission-gated UI reads permissions off the JWT and must stay aligned with backend permission names (e.g. `billing.pay`, `settings.view`).
- No hardcoded user-facing strings in feature code — use `useTranslation()` / `t()`, and keep `en.json` / `es.json` / `pt.json` in key-parity.
- New shadcn components: run `npm run ui:add <name>` rather than hand-rolling primitives, to stay consistent with the existing `components/ui/*` set.

## Backend

This frontend expects a sibling backend implementing the ELYON REST/error contract (see `docs/elyon-result-problemdetails-template.md` for the ProblemDetails shape). Any change to billing DTOs, onboarding/lifecycle status, auth payloads, permissions, or tenant switching should be verified against the backend before being considered done.
