import type { Metadata } from "next";
import { Suspense } from "react";
import { headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import RouteLoading from "@/components/shared/route-loading";
import { WorkspaceShell } from "../workspace-shell";
import EventsManager from "./events-manager";

export const metadata: Metadata = { title: "Wedding events | Wedora", robots: { index: false } };

export default function EventsPage({ params }: { params: Promise<{ workspaceId: string }> }) {
  return <Suspense fallback={<RouteLoading title="Opening your event schedule" description="Confirming your wedding access and loading your events." />}><EventsContent params={params} /></Suspense>;
}

async function EventsContent({ params }: { params: Promise<{ workspaceId: string }> }) {
  const { workspaceId } = await params;
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user) redirect(`/sign-in?returnTo=${encodeURIComponent(`/weddings/${workspaceId}/events`)}`);
  const workspace = await prisma.weddingWorkspace.findFirst({
    where: { id: workspaceId, memberships: { some: { userId: session.user.id } } },
    select: { id: true, name: true, partnerOne: true, partnerTwo: true, timezone: true, memberships: { where: { userId: session.user.id }, select: { role: true } } },
  });
  if (!workspace) notFound();
  const couple = workspace.partnerOne && workspace.partnerTwo ? `${workspace.partnerOne} & ${workspace.partnerTwo}` : workspace.name;
  return <WorkspaceShell workspaceId={workspace.id} couple={couple} userName={session.user.name || session.user.email} userEmail={session.user.email} role={workspace.memberships[0]?.role === "ADMIN" ? "ADMIN" : "MANAGER"} active="events">
    <EventsManager workspaceId={workspace.id} timeZone={workspace.timezone} />
  </WorkspaceShell>;
}
