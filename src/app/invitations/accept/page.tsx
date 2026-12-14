import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { createHash } from "node:crypto";
import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import SignOutButton from "@/components/shared/sign-out-button";
import AcceptInvitation from "./accept-invitation";
import styles from "./page.module.css";

export const metadata: Metadata = { title: "Accept wedding invitation | Wedora", robots: { index: false } };

export default function AcceptInvitationPage({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  return <Suspense fallback={<InvitationLoading />}><InvitationContent searchParams={searchParams} /></Suspense>;
}

async function InvitationContent({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  const { token = "" } = await searchParams;
  const safeToken = token.length >= 32 && token.length <= 100 ? token : "";
  const tokenHash = safeToken ? createHash("sha256").update(safeToken).digest("hex") : "";
  const invitation = tokenHash ? await prisma.workspaceInvitation.findUnique({ where: { tokenHash }, include: { workspace: { select: { name: true } } } }) : null;
  const session = await auth.api.getSession({ headers: await headers() });
  const active = !!invitation && !invitation.revokedAt && !invitation.acceptedAt && invitation.expiresAt > new Date();
  const roleLabel = invitation?.role === "ADMIN" ? "Admin" : "Manager";

  return <main className={styles.page}>
    <Link className={styles.brand} href="/">✳ <span>wedora</span></Link>
    <section className={styles.card}>
      <div className={styles.mark} aria-hidden="true">✳</div>
      <p className={styles.eyebrow}>WEDDING WORKSPACE INVITATION</p>
      {!active || !invitation ? <>
        <h1>This invitation isn’t active</h1>
        <p className={styles.intro}>The link may have expired, been used, or been revoked. Ask the wedding Admin to send a fresh invitation.</p>
        <Link className={styles.button} href="/">Return to Wedora</Link>
      </> : <>
        <h1>You’re invited as a {roleLabel}</h1>
        <p className={styles.intro}><strong>{invitation.workspace.name}</strong> is inviting you to join its private wedding workspace with {roleLabel} access.</p>
        <p className={styles.email}>Invitation sent to <strong>{invitation.email}</strong></p>
        {!session?.user ? <>
          <p className={styles.hint}>Sign in or create an account using the invited email address to accept.</p>
          <div className={styles.actions}>
            <Link className={styles.button} href={`/sign-in?returnTo=${encodeURIComponent(`/invitations/accept?token=${safeToken}`)}`}>Sign in</Link>
            <Link className={styles.secondary} href={`/sign-up?returnTo=${encodeURIComponent(`/invitations/accept?token=${safeToken}`)}`}>Create account</Link>
          </div>
        </> : session.user.email.toLowerCase() !== invitation.email.toLowerCase() ? <><p className={styles.error} role="alert">You’re signed in as {session.user.email}. Sign out, then sign in with {invitation.email} to accept this invitation.</p><div className={styles.signOutAction}><SignOutButton redirectTo={`/invitations/accept?token=${encodeURIComponent(safeToken)}`} /></div></> : <AcceptInvitation token={safeToken} />}
      </>}
    </section>
    <p className={styles.privacy}>Only the invited account can accept this invitation.</p>
  </main>;
}

function InvitationLoading() {
  return <main className={styles.page}>
    <Link className={styles.brand} href="/">✳ <span>wedora</span></Link>
    <section className={styles.card} aria-busy="true">
      <div className={styles.mark} aria-hidden="true">✳</div>
      <p className={styles.eyebrow}>WEDDING WORKSPACE INVITATION</p>
      <h1>Loading invitation…</h1>
      <p className={styles.intro}>Checking that this private invitation is still active.</p>
    </section>
  </main>;
}
