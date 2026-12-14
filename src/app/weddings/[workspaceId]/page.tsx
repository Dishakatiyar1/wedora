import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import SignOutButton from "@/components/shared/sign-out-button";
import InvitationDelivery from "./invitation-delivery";
import { InviteManager, WorkspaceDetailsEditor, WorkspaceMembers } from "./workspace-controls";
import styles from "./workspace.module.css";

export const metadata: Metadata = { title: "Wedding workspace | Wedora", robots: { index: false } };

export default function WeddingWorkspacePage({ params }: { params: Promise<{ workspaceId: string }> }) {
  return <Suspense fallback={<WorkspaceLoading />}><WorkspaceContent params={params} /></Suspense>;
}

async function WorkspaceContent({ params }: { params: Promise<{ workspaceId: string }> }) {
  const { workspaceId } = await params;
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user) redirect(`/sign-in?returnTo=${encodeURIComponent(`/weddings/${workspaceId}`)}`);
  const workspace = await prisma.weddingWorkspace.findFirst({
    where: { id: workspaceId, memberships: { some: { userId: session.user.id } } },
    include: {
      memberships: { include: { user: { select: { name: true, email: true } } } },
      invitations: { where: { role: "ADMIN", revokedAt: null }, orderBy: { createdAt: "desc" }, take: 1 },
    },
  });
  if (!workspace) notFound();
  const partnerInvitation = workspace.invitations[0];
  const currentMembership = workspace.memberships.find((member) => member.userId === session.user.id);
  const isAdmin = currentMembership?.role === "ADMIN";
  const managerInvitations = isAdmin ? await prisma.workspaceInvitation.findMany({
    where: { workspaceId: workspace.id, role: "MANAGER", acceptedAt: null, revokedAt: null },
    orderBy: { createdAt: "desc" },
    take: 20,
  }) : [];

  return <main className={styles.page}>
    <header className={styles.header}><Link className={styles.brand} href="/">✳ <span>wedora</span></Link><div className={styles.accountActions}><span className={styles.account}>Signed in as {session.user.email}</span><SignOutButton /></div></header>
    <section className={styles.hero}>
      <p className={styles.eyebrow}>YOUR PRIVATE WEDDING SPACE</p>
      <h1>{workspace.name}</h1>
      <p className={styles.subtitle}>{isAdmin ? "You are an Admin and can manage wedding details and members." : "You are a Manager and can help with wedding planning."}</p>
      <WorkspaceDetailsEditor isAdmin={isAdmin} workspace={{ id: workspace.id, partnerOne: workspace.partnerOne, partnerTwo: workspace.partnerTwo, weddingDate: workspace.weddingDate?.toISOString().slice(0, 10) ?? "", timezone: workspace.timezone, city: workspace.city ?? "", venue: workspace.venue ?? "" }} />
    </section>
    <section className={styles.panels} aria-label="Workspace setup status">
      <article className={styles.panel}>
        <div className={styles.panelIcon} aria-hidden="true">♙</div>
        <p className={styles.eyebrow}>WEDDING TEAM</p>
        <h2>Your wedding team</h2>
        <WorkspaceMembers workspaceId={workspace.id} currentUserId={session.user.id} members={workspace.memberships} isAdmin={isAdmin} />
        {partnerInvitation && <InvitationDelivery workspaceId={workspace.id} invitationId={partnerInvitation.id} email={partnerInvitation.email} status={partnerInvitation.acceptedAt ? "accepted" : partnerInvitation.expiresAt <= new Date() ? "expired" : partnerInvitation.deliveryStatus === "SENT" ? "sent" : "pending"} />}
        {isAdmin && <><InviteManager workspaceId={workspace.id} />{managerInvitations.map((invitation) => <InvitationDelivery key={invitation.id} workspaceId={workspace.id} invitationId={invitation.id} email={invitation.email} role="MANAGER" status={invitation.expiresAt <= new Date() ? "expired" : invitation.deliveryStatus === "SENT" ? "sent" : "pending"} />)}</>}
      </article>
      <article className={styles.panel}>
        <div className={styles.panelIcon} aria-hidden="true">✳</div>
        <p className={styles.eyebrow}>NEXT UP</p>
        <h2>Your planning space</h2>
        <p className={styles.panelCopy}>Your wedding details and team are in place. Guest lists, events, tasks, and the wedding dashboard are the next pieces to build.</p>
        <span className={styles.comingSoon}>Planning tools are coming next</span>
      </article>
    </section>
  </main>;
}

function WorkspaceLoading() {
  return <main className={styles.page} aria-busy="true">
    <header className={styles.header}><Link className={styles.brand} href="/">✳ <span>wedora</span></Link></header>
    <section className={styles.hero}><p className={styles.eyebrow}>YOUR PRIVATE WEDDING SPACE</p><h1>Loading your wedding…</h1><p className={styles.subtitle}>Checking your workspace access.</p></section>
  </main>;
}
