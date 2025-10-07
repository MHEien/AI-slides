import { randomUUID } from "crypto";

import type { TRPCRouterRecord } from "@trpc/server";
import { TRPCError } from "@trpc/server";
import { and, asc, eq } from "drizzle-orm";
import { z } from "zod/v4";

import {
  CreateWorkspaceInviteSchema,
  CreateWorkspaceMemberSchema,
  CreateWorkspaceSchema,
  UpdateWorkspacePlanSchema,
  workspace,
  workspaceInvite,
  workspaceMember,
} from "@acme/db/schema";

import { protectedProcedure } from "../trpc";

const WorkspaceSlugSchema = CreateWorkspaceSchema.shape.slug;

function isPostgresError(error: unknown): error is { code: string } {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    typeof (error as { code: string }).code === "string"
  );
}

export const workspaceRouter = {
  list: protectedProcedure.query(async ({ ctx }) => {
    const userId = ctx.session.user.id;

    const rows = await ctx.db
      .select({
        workspace,
        membership: workspaceMember,
      })
      .from(workspaceMember)
      .innerJoin(workspace, eq(workspaceMember.workspaceId, workspace.id))
      .where(eq(workspaceMember.userId, userId))
      .orderBy(asc(workspace.name));

    return rows.map((row) => ({
      workspace: row.workspace,
      membership: row.membership,
    }));
  }),

  bySlug: protectedProcedure
    .input(z.object({ slug: WorkspaceSlugSchema }))
    .query(async ({ ctx, input }) => {
      const userId = ctx.session.user.id;

      const row = await ctx.db
        .select({
          workspace,
          membership: workspaceMember,
        })
        .from(workspace)
        .innerJoin(workspaceMember, eq(workspaceMember.workspaceId, workspace.id))
        .where(
          and(
            eq(workspace.slug, input.slug),
            eq(workspaceMember.userId, userId),
          ),
        )
        .limit(1);

      if (!row[0]) {
        throw new TRPCError({ code: "NOT_FOUND" });
      }

      return row[0];
    }),

  create: protectedProcedure
    .input(CreateWorkspaceSchema)
    .mutation(async ({ ctx, input }) => {
      const ownerId = ctx.session.user.id;

      try {
        const result = await ctx.db.transaction(async (tx) => {
          const [createdWorkspace] = await tx
            .insert(workspace)
            .values({
              ...input,
              ownerId,
            })
            .returning();

          if (!createdWorkspace) {
            throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });
          }

          await tx.insert(workspaceMember).values({
            workspaceId: createdWorkspace.id,
            userId: ownerId,
            role: "owner",
          });

          return createdWorkspace;
        });

        return result;
      } catch (error) {
        if (isPostgresError(error) && error.code === "23505") {
          throw new TRPCError({
            code: "CONFLICT",
            message: "Workspace slug already exists",
          });
        }

        throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", cause: error });
      }
    }),

  invite: protectedProcedure
    .input(
      CreateWorkspaceInviteSchema.extend({
        workspaceId: z.string().uuid(),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      const inviterId = ctx.session.user.id;

      const membership = await ctx.db
        .select()
        .from(workspaceMember)
        .where(
          and(
            eq(workspaceMember.workspaceId, input.workspaceId),
            eq(workspaceMember.userId, inviterId),
          ),
        )
        .limit(1);

      if (!membership[0]) {
        throw new TRPCError({ code: "FORBIDDEN" });
      }

      const inviterRole = membership[0].role;
      if (inviterRole === "viewer" || inviterRole === "member") {
        throw new TRPCError({ code: "FORBIDDEN" });
      }

      const token = randomUUID().replace(/-/g, "");

      const [invite] = await ctx.db
        .insert(workspaceInvite)
        .values({
          workspaceId: input.workspaceId,
          email: input.email,
          role: input.role,
          token,
          invitedById: inviterId,
          expiresAt: input.expiresAt,
        })
        .onConflictDoUpdate({
          target: [workspaceInvite.workspaceId, workspaceInvite.email],
          set: {
            role: input.role,
            status: "pending",
            token,
            invitedById: inviterId,
            expiresAt: input.expiresAt,
            updatedAt: new Date(),
          },
        })
        .returning();

      return invite;
    }),

  updatePlan: protectedProcedure
    .input(
      UpdateWorkspacePlanSchema.extend({
        workspaceId: z.string().uuid(),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      const userId = ctx.session.user.id;

      const membership = await ctx.db
        .select()
        .from(workspaceMember)
        .where(
          and(
            eq(workspaceMember.workspaceId, input.workspaceId),
            eq(workspaceMember.userId, userId),
          ),
        )
        .limit(1);

      const membershipRecord = membership[0];

      if (!membershipRecord || membershipRecord.role !== "owner") {
        throw new TRPCError({ code: "FORBIDDEN" });
      }

      const [updated] = await ctx.db
        .update(workspace)
        .set({
          plan: input.plan,
          stripeCustomerId: input.stripeCustomerId,
          stripeSubscriptionId: input.stripeSubscriptionId,
          updatedAt: new Date(),
        })
        .where(eq(workspace.id, input.workspaceId))
        .returning();

      if (!updated) {
        throw new TRPCError({ code: "NOT_FOUND" });
      }

      return updated;
    }),

  addMember: protectedProcedure
    .input(
      CreateWorkspaceMemberSchema.extend({
        workspaceId: z.string().uuid(),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      const requesterId = ctx.session.user.id;

      const [requester] = await ctx.db
        .select()
        .from(workspaceMember)
        .where(
          and(
            eq(workspaceMember.workspaceId, input.workspaceId),
            eq(workspaceMember.userId, requesterId),
          ),
        )
        .limit(1);

      if (!requester) {
        throw new TRPCError({ code: "FORBIDDEN" });
      }

      const canManageMembers =
        requester.role === "owner" || requester.role === "admin";

      if (!canManageMembers) {
        throw new TRPCError({ code: "FORBIDDEN" });
      }

      const [member] = await ctx.db
        .insert(workspaceMember)
        .values({
          workspaceId: input.workspaceId,
          userId: input.userId,
          role: input.role,
          invitedById: requesterId,
        })
        .onConflictDoUpdate({
          target: [workspaceMember.workspaceId, workspaceMember.userId],
          set: {
            role: input.role,
            invitedById: requesterId,
          },
        })
        .returning();

      return member;
    }),
} satisfies TRPCRouterRecord;
