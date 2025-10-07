# Workspace Data Model

New tables under `packages/db/src/schema.ts` define the baseline for multi-tenant workspaces, matching ADR 0003 requirements.

## Tables & Enums
- `workspace_plan` enum → `free`, `pro`, `teams`.
- `workspace_role` enum → `owner`, `admin`, `member`, `viewer`.
- `workspace_invite_status` enum → `pending`, `accepted`, `revoked`, `expired`.

### `workspace`
Key columns: `id`, `name`, `slug` (unique), `ownerId`, `plan`, optional Stripe fields, `billingEmail`, JSON `metadata`, timestamps, soft-delete `archivedAt`.

### `workspace_member`
Links users to workspaces with a role, tracks inviter, and enforces uniqueness `(workspaceId, userId)` plus a user lookup index.

### `workspace_invite`
Stores pending invites by email with desired role, token, status lifecycle, expiration, and auditing timestamps.

## Companion Schemas
Zod helpers exported for create/update flows:
- `CreateWorkspaceSchema`
- `UpdateWorkspacePlanSchema`
- `CreateWorkspaceMemberSchema`
- `CreateWorkspaceInviteSchema`

## Next Steps
1. Generate and run a migration (`pnpm db:push`) once Supabase credentials are set locally.
2. Consume tRPC handlers in `@acme/api` (`workspaceRouter`) for listing, creating, inviting, and plan updates.
3. Extend billing integration to populate `stripeCustomerId`/`stripeSubscriptionId` during plan upgrades.
4. Add test fixtures covering default role assignments and invite lifecycle.
