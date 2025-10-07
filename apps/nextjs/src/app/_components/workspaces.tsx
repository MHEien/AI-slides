"use client";

import { useEffect, useRef } from "react";
import type { ReactNode } from "react";

import {
  useMutation,
  useQueryClient,
  useSuspenseQuery,
} from "@tanstack/react-query";

import type { RouterOutputs } from "@acme/api";
import { CreateWorkspaceSchema } from "@acme/db/schema";
import { cn } from "@acme/ui";
import { Button } from "@acme/ui/button";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
  useForm,
} from "@acme/ui/form";
import { Input } from "@acme/ui/input";
import { toast } from "@acme/ui/toast";

import { useTRPC } from "~/trpc/react";

const WorkspaceFormSchema = CreateWorkspaceSchema.extend({
  billingEmail: CreateWorkspaceSchema.shape.billingEmail.optional(),
});

function slugify(value: string) {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 64);
}

export function CreateWorkspaceForm() {
  const trpc = useTRPC();
  const queryClient = useQueryClient();

  const form = useForm({
    schema: WorkspaceFormSchema,
    defaultValues: {
      name: "",
      slug: "",
      billingEmail: undefined,
    },
  });

  const slugManuallyEditedRef = useRef(false);

  useEffect(() => {
    const subscription = form.watch((value, info) => {
      if (info.name === "name" && !slugManuallyEditedRef.current) {
        const nextSlug = slugify(value.name ?? "");
        form.setValue("slug", nextSlug, {
          shouldDirty: true,
          shouldValidate: true,
        });
      }
    });

    return () => subscription.unsubscribe();
  }, [form]);

  const createWorkspace = useMutation(
    trpc.workspace.create.mutationOptions({
      onSuccess: async () => {
        slugManuallyEditedRef.current = false;
        form.reset();
        await queryClient.invalidateQueries(trpc.workspace.pathFilter());
        toast.success("Workspace created");
      },
      onError: (err) => {
        if (err.data?.code === "CONFLICT") {
          toast.error("Workspace slug already exists");
          return;
        }
        if (err.data?.code === "UNAUTHORIZED") {
          toast.error("Please sign in to create a workspace");
          return;
        }
        toast.error("Failed to create workspace");
      },
    }),
  );

  return (
    <Form {...form}>
      <form
        className="flex w-full max-w-2xl flex-col gap-4"
        onSubmit={form.handleSubmit((values) => {
          const normalizedBillingEmail = values.billingEmail?.trim();
          const normalizedSlug = slugify(values.slug);

          createWorkspace.mutate({
            name: values.name.trim(),
            slug: normalizedSlug,
            billingEmail:
              normalizedBillingEmail && normalizedBillingEmail.length > 0
                ? normalizedBillingEmail
                : undefined,
          });
        })}
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField
            control={form.control}
            name="name"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Name</FormLabel>
                <FormControl>
                  <Input {...field} placeholder="Acme Studio" />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="slug"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Slug</FormLabel>
                <FormControl>
                  <Input
                    {...field}
                    placeholder="acme-studio"
                    onChange={(event) => {
                      slugManuallyEditedRef.current = true;
                      field.onChange(event);
                    }}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>
        <FormField
          control={form.control}
          name="billingEmail"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Billing email (optional)</FormLabel>
              <FormControl>
                <Input
                  {...field}
                  value={field.value ?? ""}
                  placeholder="finance@acme.co"
                  onChange={(event) => {
                    const next = event.target.value;
                    field.onChange(next.length === 0 ? undefined : next);
                  }}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <Button className="self-start" disabled={createWorkspace.isPending}>
          {createWorkspace.isPending ? "Creating…" : "Create workspace"}
        </Button>
      </form>
    </Form>
  );
}

export function WorkspaceList() {
  const trpc = useTRPC();
  const { data } = useSuspenseQuery(trpc.workspace.list.queryOptions());

  if (data.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-primary/40 p-8 text-center">
        <p className="text-lg font-semibold">No workspaces yet</p>
        <p className="text-sm text-muted-foreground">
          Create a workspace to start collaborating with your team.
        </p>
      </div>
    );
  }

  return (
    <div className="flex w-full max-w-2xl flex-col gap-4">
      {data.map((entry) => (
        <WorkspaceCard key={entry.workspace.id} entry={entry} />
      ))}
    </div>
  );
}

export function WorkspaceListSkeleton(props: { pulse?: boolean }) {
  const { pulse = true } = props;
  return (
    <div className="flex w-full max-w-2xl flex-col gap-4">
      {[0, 1, 2].map((key) => (
        <div
          key={key}
          className={cn(
            "flex flex-col gap-3 rounded-lg border border-border/60 p-4",
            pulse && "animate-pulse",
          )}
        >
          <div className="h-6 w-1/3 rounded bg-muted" />
          <div className="h-4 w-1/2 rounded bg-muted" />
        </div>
      ))}
    </div>
  );
}

function WorkspaceCard(props: {
  entry: RouterOutputs["workspace"]["list"][number];
}) {
  const { entry } = props;
  const createdAt =
    entry.workspace.createdAt instanceof Date
      ? entry.workspace.createdAt
      : new Date(entry.workspace.createdAt);

  return (
    <div className="flex flex-col gap-4 rounded-lg border border-border/60 p-4 shadow-sm">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-semibold">{entry.workspace.name}</h2>
          <p className="text-sm text-muted-foreground">
            {entry.workspace.slug} · Created {createdAt.toLocaleDateString()}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <StatusPill>Plan: {entry.workspace.plan}</StatusPill>
          <StatusPill intent="secondary">
            Role: {entry.membership.role}
          </StatusPill>
        </div>
      </div>
      {entry.workspace.billingEmail ? (
        <p className="text-sm text-muted-foreground">
          Billing contact: {entry.workspace.billingEmail}
        </p>
      ) : null}
    </div>
  );
}

function StatusPill(props: {
  children: ReactNode;
  intent?: "default" | "secondary";
}) {
  const { children, intent = "default" } = props;
  const intentClass =
    intent === "secondary"
      ? "border-transparent bg-muted text-foreground"
      : "border-primary/40 bg-primary/5 text-primary";

  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full border px-2 py-0.5 text-xs font-medium uppercase tracking-wide",
        intentClass,
      )}
    >
      {children}
    </span>
  );
}
