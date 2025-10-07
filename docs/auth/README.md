# Better Auth Configuration Audit

This document maps the current Better Auth setup that ships with the repo so future work on workspaces, MFA, and enterprise SSO starts from a shared baseline.

## Runtime Components
- `packages/auth/src/index.ts` exposes `initAuth` with Better Auth + Drizzle, Expo plugin, and OAuth proxy plugin.
- `apps/nextjs/src/auth/server.ts` initializes the shared instance for Next.js and wires Vercel-aware base URLs.
- `packages/auth/script/auth-cli.ts` reuses `initAuth` for schema generation invoked by `pnpm --filter @acme/auth generate`.

## Environment Variables & Secrets
| Variable | Required | Loaded By | Purpose | Notes |
| --- | --- | --- | --- | --- |
| `POSTGRES_URL` | ✅ | `apps/nextjs/src/env.ts` | Drizzle connection string (Supabase by default). | Needs to point at the shared Postgres instance hosting Better Auth tables. |
| `AUTH_SECRET` | ✅ (prod) | `packages/auth/env.ts` | Better Auth signing/encryption secret. | Optional in local dev but recommended; generate via `openssl rand -base64 32`. |
| `AUTH_DISCORD_ID` | ✅ | `packages/auth/env.ts` | Discord OAuth client ID. | Configured in Discord Developer Portal callbacks. |
| `AUTH_DISCORD_SECRET` | ✅ | `packages/auth/env.ts` | Discord OAuth client secret. | Keep private; use separate credentials per environment. |
| `VERCEL_ENV` | Provided by platform | `apps/nextjs/src/auth/server.ts` | Determines `baseUrl` logic. | Fallback to `development` when running locally. |
| `VERCEL_URL` | Provided by platform | `apps/nextjs/src/auth/server.ts` | Preview deployment hostname. | Required for correct OAuth redirect URLs in preview builds. |
| `VERCEL_PROJECT_PRODUCTION_URL` | Provided by platform/manual | `apps/nextjs/src/auth/server.ts` | Canonical production hostname. | Update for self-hosted deployments if not on Vercel. |

> Expo OAuth flows count on the proxy plugin; ensure the proxy deployment (Next.js) is reachable from devices.

## Derived URL Behavior
- **`baseUrl`** resolves to `https://${VERCEL_PROJECT_PRODUCTION_URL}` in production, `https://${VERCEL_URL}` in preview, otherwise `http://localhost:3000`.
- **`productionUrl`** is set to `http://${VERCEL_PROJECT_PRODUCTION_URL ?? "localhost:3000"}` and feeds the Better Auth OAuth proxy plugin.
- Discord provider redirect URI is computed as `${productionUrl}/api/auth/callback/discord`; update when introducing custom domains or additional providers.

## CLI Schema Generation
- Run `pnpm --filter @acme/auth generate` after mutating auth configuration.
- The command sources secrets from root `.env`; ensure the file mirrors `.env.example` plus real credentials.
- Output Drizzle schema lives at `packages/db/src/auth-schema.ts` and should be committed.

## Integration Flags & Defaults
- `trustedOrigins: ["expo://"]` permits Expo deep link callbacks; extend when adding other native schemes.
- Expo plugin is enabled by default; remove from `plugins` array if a web-only build is required.
- OAuth proxy plugin currently assumes the Next.js app handles proxying; align deployment target before initiating mobile QA.

## Open Follow-Ups (ADR 0003)
1. Design workspace/member schema in `packages/db` (invites, RBAC roles, Stripe account linkage).
2. Draft WorkOS (or equivalent) spike to scope enterprise SSO/SCIM.
3. Add auth security scenarios (session expiry, MFA) to the future evaluation suite once `tooling/evals` is replaced.

Use this document as the canonical reference when rotating secrets, adding providers, or extending Better Auth for Teams tier requirements.
