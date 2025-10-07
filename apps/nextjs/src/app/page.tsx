import { Suspense } from "react";

import { HydrateClient, prefetch, trpc } from "~/trpc/server";
import { AuthShowcase } from "./_components/auth-showcase";
import {
  CreateWorkspaceForm,
  WorkspaceList,
  WorkspaceListSkeleton,
} from "./_components/workspaces";

export default function HomePage() {
  prefetch(trpc.workspace.list.queryOptions());

  return (
    <HydrateClient>
      <main className="container h-screen py-16">
        <div className="flex flex-col items-center justify-center gap-4">
          <h1 className="text-center text-5xl font-extrabold tracking-tight sm:text-[5rem]">
            AI Slides Workspaces
          </h1>
          <AuthShowcase />

          <CreateWorkspaceForm />
          <Suspense fallback={<WorkspaceListSkeleton />}>
            <WorkspaceList />
          </Suspense>
        </div>
      </main>
    </HydrateClient>
  );
}
