# 0003 — Authentication & Identity Stack

- **Status**: Accepted
- **Date**: 2025-10-07
- **Owner**: Application Platform

## Context
The template ships with [Better Auth](https://www.better-auth.com/) already wired to our shared Drizzle ORM layer. Our SaaS goals require:
- Social + email login out of the box
- Workspace membership and role granularity for Teams plans
- Support for mobile/Expo clients
- A clear path to enterprise SSO/SCIM and usage tracking per subscription tier

Alternatives such as Clerk or Supabase Auth would add per-seat costs or require reworking existing adapters. We want to double-down on the built-in stack while documenting a path for advanced use cases.

## Decision
Standardize on **Better Auth** (with the Drizzle adapter against Supabase Postgres) as the primary auth layer across Next.js, Expo, and backend services. All future identity work (role management, sessions, MFA) should extend the existing package in `packages/auth`. For enterprise SSO/SCIM, we will integrate WorkOS/B2B connectors when demand arises.

## Consequences
- ✅ Consistent auth APIs across web and Expo via Better Auth plugins.
- ✅ Control over user/workspace schema with no external vendor lock-in.
- ⚠️ We own implementation of advanced enterprise features (SCIM, audit logging, MFA).
- ⚠️ Need to ensure Better Auth upgrades are tracked to avoid API drift.

## Follow-up
1. Audit the current Better Auth configuration (`packages/auth/src/index.ts`, `apps/nextjs/src/auth/server.ts`) to map required environment variables and secrets. _Status: in progress — see `docs/auth/README.md`._
2. Design the workspace/member schema in the DB package, including invites and RBAC roles. _Status: completed — see `packages/db/src/schema.ts` and `docs/db/workspace-schema.md`; run migrations to apply._
3. Create an integration spike for WorkOS (or similar) to assess effort for enterprise SSO/SCIM ahead of Teams tier launch.
4. Add security testing (session expiry, MFA flows) to the future automated evaluation suite.
