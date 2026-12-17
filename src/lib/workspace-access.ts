import "server-only";
import { cache } from "react";
import { headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export const getWorkspaceAccess = cache(async (workspaceId: string) => {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user?.emailVerified) redirect(`/sign-in?returnTo=${encodeURIComponent(`/weddings/${workspaceId}`)}`);
  const workspace = await prisma.weddingWorkspace.findFirst({
    where: { id: workspaceId, memberships: { some: { userId: session.user.id } } },
    select: { id: true, name: true, partnerOne: true, partnerTwo: true, currency: true, timezone: true, memberships: { where: { userId: session.user.id }, select: { role: true } } },
  });
  if (!workspace) notFound();
  const couple = workspace.partnerOne && workspace.partnerTwo ? `${workspace.partnerOne} & ${workspace.partnerTwo}` : workspace.name;
  return { session, workspace, couple };
});
