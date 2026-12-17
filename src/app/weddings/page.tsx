import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import SignOutButton from "@/components/shared/sign-out-button";
import RouteLoading from "@/components/shared/route-loading";
import WeddingSpacesRecovery from "./wedding-spaces-recovery";
import styles from "./weddings.module.css";

export const metadata: Metadata = { title: "Your weddings | Wedora", robots: { index: false } };

export default function WeddingsPage() {
  return <Suspense fallback={<RouteLoading title="Finding your wedding space" description="Checking your membership so we can open the right wedding." />}><WeddingsContent /></Suspense>;
}

async function WeddingsContent() {
  const requestHeaders = await headers();
  let session;
  try {
    session = await auth.api.getSession({ headers: requestHeaders });
  } catch (error) {
    console.error("Wedding spaces session lookup failed:", error);
    return <WeddingSpacesRecovery />;
  }
  if (!session?.user?.emailVerified) redirect("/sign-in?returnTo=%2Fweddings");

  let memberships;
  try {
    memberships = await prisma.membership.findMany({
      where: { userId: session.user.id },
      include: { workspace: { select: { id: true, name: true, weddingDate: true, city: true, venue: true, timezone: true } } },
      orderBy: { createdAt: "desc" },
    });
  } catch (error) {
    console.error("Wedding spaces membership lookup failed:", error);
    return <WeddingSpacesRecovery />;
  }
  if (memberships.length === 0) redirect("/weddings/new");
  if (memberships.length === 1) redirect(`/weddings/${encodeURIComponent(memberships[0].workspace.id)}`);

  return <main className={styles.page}>
    <header className={styles.header}><Link className={styles.brand} href="/">✳ <span>wedora</span></Link><div className={styles.account}><span>{session.user.email}</span><SignOutButton /></div></header>
    <section className={styles.intro}><p className={styles.eyebrow}>YOUR WEDDING SPACES</p><h1>Choose a wedding</h1><p>Pick the workspace you want to open.</p></section>
    <div className={styles.list}>{memberships.map(({ workspace, role }) => <Link className={styles.card} href={`/weddings/${encodeURIComponent(workspace.id)}`} key={workspace.id}>
      <span className={styles.cardMark} aria-hidden="true">✳</span><span className={styles.cardInfo}><strong>{workspace.name}</strong><small>{workspace.weddingDate ? formatWeddingDate(workspace.weddingDate, workspace.timezone) : "Wedding date not set"}{workspace.city ? ` · ${workspace.city}` : ""}</small></span><span className={styles.role}>{role === "ADMIN" ? "Admin" : "Manager"}</span><span className={styles.arrow} aria-hidden="true">→</span>
    </Link>)}</div>
  </main>;
}

function formatWeddingDate(date: Date, timeZone: string) {
  try {
    return new Intl.DateTimeFormat("en-IN", { dateStyle: "long", timeZone }).format(date);
  } catch {
    return new Intl.DateTimeFormat("en-IN", { dateStyle: "long", timeZone: "UTC" }).format(date);
  }
}
