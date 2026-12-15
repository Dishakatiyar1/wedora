import type { Metadata } from "next";
import { Suspense } from "react";
import { headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import RouteLoading from "@/components/shared/route-loading";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { WorkspaceShell } from "../workspace-shell";
import InvitationsPage from "./invitations";

export const metadata: Metadata = { title: "Wedding invitations | Wedora", robots: { index: false } };
export default function Page({ params }: { params: Promise<{ workspaceId: string }> }) {
  return <Suspense fallback={<RouteLoading title="Opening your invitations" description="Confirming your wedding access and checking delivery history." />}><Content params={params} /></Suspense>;
}
async function Content({ params }: { params: Promise<{ workspaceId: string }> }) {
  const { workspaceId } = await params;
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user) redirect(`/sign-in?returnTo=${encodeURIComponent(`/weddings/${workspaceId}/invitations`)}`);
  const workspace = await prisma.weddingWorkspace.findFirst({ where: { id: workspaceId, memberships: { some: { userId: session.user.id } } }, select: { id: true, name: true, partnerOne: true, partnerTwo: true, memberships: { where: { userId: session.user.id }, select: { role: true } } } });
  if (!workspace) notFound();
  const couple = workspace.partnerOne && workspace.partnerTwo ? `${workspace.partnerOne} & ${workspace.partnerTwo}` : workspace.name;
  return <WorkspaceShell workspaceId={workspace.id} couple={couple} userName={session.user.name || session.user.email} userEmail={session.user.email} role={workspace.memberships[0]?.role === "ADMIN" ? "ADMIN" : "MANAGER"} active="invitations"><InvitationsPage workspaceId={workspace.id} couple={couple} /></WorkspaceShell>;
}
