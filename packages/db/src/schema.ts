import { relations, sql } from "drizzle-orm";
import {
  index,
  jsonb,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
} from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

import { user } from "./auth-schema";

export const workspacePlanEnum = pgEnum("workspace_plan", [
  "free",
  "pro",
  "teams",
]);

export const workspaceRoleEnum = pgEnum("workspace_role", [
  "owner",
  "admin",
  "member",
  "viewer",
]);

export const workspaceInviteStatusEnum = pgEnum("workspace_invite_status", [
  "pending",
  "accepted",
  "revoked",
  "expired",
]);

export const workspace = pgTable(
  "workspace",
  {
    id: uuid("id").defaultRandom().primaryKey().notNull(),
    name: varchar("name", { length: 128 }).notNull(),
    slug: varchar("slug", { length: 64 }).notNull(),
    ownerId: text("owner_id")
      .notNull()
      .references(() => user.id, { onDelete: "restrict" }),
    plan: workspacePlanEnum("plan").notNull().default("free"),
    stripeCustomerId: varchar("stripe_customer_id", { length: 191 }),
    stripeSubscriptionId: varchar("stripe_subscription_id", { length: 191 }),
    billingEmail: varchar("billing_email", { length: 320 }),
    metadata: jsonb("metadata")
      .$type<Record<string, unknown>>()
      .default({})
      .notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .$onUpdateFn(() => sql`now()`)
      .notNull(),
    archivedAt: timestamp("archived_at", { withTimezone: true }),
  },
  (workspace) => ({
    workspaceSlugUnique: uniqueIndex("workspace_slug_unique").on(workspace.slug),
    workspaceOwnerIndex: index("workspace_owner_id_idx").on(workspace.ownerId),
  }),
);

export const workspaceMember = pgTable(
  "workspace_member",
  {
    id: uuid("id").defaultRandom().primaryKey().notNull(),
    workspaceId: uuid("workspace_id")
      .notNull()
      .references(() => workspace.id, { onDelete: "cascade" }),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    role: workspaceRoleEnum("role").notNull().default("member"),
    invitedById: text("invited_by_user_id").references(() => user.id, {
      onDelete: "set null",
    }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (workspaceMember) => ({
    workspaceMemberUnique: uniqueIndex("workspace_member_workspace_id_user_id_idx").on(
      workspaceMember.workspaceId,
      workspaceMember.userId,
    ),
    workspaceMemberUserIndex: index("workspace_member_user_id_idx").on(
      workspaceMember.userId,
    ),
  }),
);

export const workspaceInvite = pgTable(
  "workspace_invite",
  {
    id: uuid("id").defaultRandom().primaryKey().notNull(),
    workspaceId: uuid("workspace_id")
      .notNull()
      .references(() => workspace.id, { onDelete: "cascade" }),
    email: varchar("email", { length: 320 }).notNull(),
    role: workspaceRoleEnum("role").notNull().default("member"),
    token: varchar("token", { length: 64 }).notNull().unique(),
    status: workspaceInviteStatusEnum("status").notNull().default("pending"),
    invitedById: text("invited_by_user_id").references(() => user.id, {
      onDelete: "set null",
    }),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    acceptedAt: timestamp("accepted_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .$onUpdateFn(() => sql`now()`)
      .notNull(),
  },
  (workspaceInvite) => ({
    workspaceInviteUnique: uniqueIndex(
      "workspace_invite_workspace_id_email_unique",
    ).on(workspaceInvite.workspaceId, workspaceInvite.email),
  }),
);

export const workspaceRelations = relations(workspace, ({ one, many }) => ({
  owner: one(user, {
    fields: [workspace.ownerId],
    references: [user.id],
  }),
  members: many(workspaceMember),
  invites: many(workspaceInvite),
}));

export const workspaceMemberRelations = relations(
  workspaceMember,
  ({ one }) => ({
    workspace: one(workspace, {
      fields: [workspaceMember.workspaceId],
      references: [workspace.id],
    }),
    user: one(user, {
      fields: [workspaceMember.userId],
      references: [user.id],
    }),
    invitedBy: one(user, {
      fields: [workspaceMember.invitedById],
      references: [user.id],
    }),
  }),
);

export const workspaceInviteRelations = relations(
  workspaceInvite,
  ({ one }) => ({
    workspace: one(workspace, {
      fields: [workspaceInvite.workspaceId],
      references: [workspace.id],
    }),
    invitedBy: one(user, {
      fields: [workspaceInvite.invitedById],
      references: [user.id],
    }),
  }),
);

export const Post = pgTable("post", (t) => ({
  id: t.uuid().notNull().primaryKey().defaultRandom(),
  title: t.varchar({ length: 256 }).notNull(),
  content: t.text().notNull(),
  createdAt: t.timestamp().defaultNow().notNull(),
  updatedAt: t
    .timestamp({ mode: "date", withTimezone: true })
    .$onUpdateFn(() => sql`now()`),
}));

export const CreateWorkspaceSchema = createInsertSchema(workspace, {
  name: z.string().min(1).max(128),
  slug: z
    .string()
    .min(3)
    .max(64)
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Must be a lowercase slug"),
  billingEmail: z.string().email().max(320).optional(),
}).omit({
  id: true,
  ownerId: true,
  createdAt: true,
  updatedAt: true,
  archivedAt: true,
  metadata: true,
  stripeCustomerId: true,
  stripeSubscriptionId: true,
  plan: true,
});

export const UpdateWorkspacePlanSchema = z.object({
  plan: z.enum(["free", "pro", "teams"]),
  stripeCustomerId: z.string().max(191).optional(),
  stripeSubscriptionId: z.string().max(191).optional(),
});

export const CreateWorkspaceMemberSchema = createInsertSchema(
  workspaceMember,
  {
    role: z.enum(["owner", "admin", "member", "viewer"]),
  },
).omit({
  id: true,
  createdAt: true,
  invitedById: true,
});

export const CreateWorkspaceInviteSchema = createInsertSchema(
  workspaceInvite,
  {
    email: z.string().email().max(320),
  },
).omit({
  id: true,
  token: true,
  status: true,
  invitedById: true,
  createdAt: true,
  updatedAt: true,
  acceptedAt: true,
});

export const CreatePostSchema = createInsertSchema(Post, {
  title: z.string().max(256),
  content: z.string().max(256),
}).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export * from "./auth-schema";
