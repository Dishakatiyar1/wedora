import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getWorkspaceAccess } from "@/lib/workspace-access";
import { prisma } from "@/lib/prisma";
import InvitationDelivery from "./invitation-delivery";
import { InviteManager, WorkspaceDetailsEditor, WorkspaceMembers } from "./workspace-controls";
import { NavIcon } from "./workspace-shell";
import styles from "./workspace.module.css";

export const metadata: Metadata = { title: "Wedding overview | Wedora", robots: { index: false } };

export default async function WeddingWorkspacePage({ params }: { params: Promise<{ workspaceId: string }> }) {
  const { workspaceId } = await params;
  const { session } = await getWorkspaceAccess(workspaceId);

  const workspace = await prisma.weddingWorkspace.findFirst({
    where: { id: workspaceId, memberships: { some: { userId: session.user.id } } },
    include: {
      memberships: { include: { user: { select: { name: true, email: true } } }, orderBy: { createdAt: "asc" } },
      invitations: { where: { role: "ADMIN", revokedAt: null }, orderBy: { createdAt: "desc" }, take: 1 },
    },
  });
  if (!workspace) notFound();

  const currentMembership = workspace.memberships.find((member) => member.userId === session.user.id);
  const isAdmin = currentMembership?.role === "ADMIN";
  const now = new Date();
  const managerInvitations = isAdmin ? await prisma.workspaceInvitation.findMany({
    where: { workspaceId: workspace.id, role: "MANAGER", acceptedAt: null, revokedAt: null },
    orderBy: { createdAt: "desc" },
    take: 20,
  }) : [];
  const activeInviteCount = await prisma.workspaceInvitation.count({
    where: { workspaceId: workspace.id, acceptedAt: null, revokedAt: null, expiresAt: { gt: now } },
  });
  const [expenseTotals, activeTasks] = await Promise.all([
    prisma.expense.aggregate({ where: { workspaceId: workspace.id, archivedAt: null }, _sum: { actualAmount: true, amountPaid: true } }),
    prisma.task.findMany({ where: { workspaceId: workspace.id, archivedAt: null }, select: { status: true, dueDate: true } }),
  ]);
  const dateLabel = workspace.weddingDate
    ? new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "long", year: "numeric", timeZone: workspace.timezone }).format(workspace.weddingDate)
    : "Date not set";
  const countdown = workspace.weddingDate ? getWeddingCountdown(workspace.weddingDate, workspace.timezone) : null;
  const location = [workspace.venue, workspace.city].filter(Boolean).join(", ");
  const couple = workspace.partnerOne && workspace.partnerTwo ? `${workspace.partnerOne} & ${workspace.partnerTwo}` : workspace.name;
  const monogram = [workspace.partnerOne, workspace.partnerTwo]
    .map((name) => name?.trim().slice(0, 1).toUpperCase())
    .filter(Boolean)
    .join(" & ") || workspace.name.trim().slice(0, 1).toUpperCase();
  const greetingName = session.user.name?.trim().split(/\s+/)[0] || "there";
  const partnerInvitation = workspace.invitations[0];
  const memberCount = workspace.memberships.length;
  const managerCount = workspace.memberships.filter((member) => member.role === "MANAGER").length;
  const adminCount = workspace.memberships.filter((member) => member.role === "ADMIN").length;
  const actualSpend = Number(expenseTotals._sum.actualAmount?.toString() ?? 0);
  const paidSpend = Number(expenseTotals._sum.amountPaid?.toString() ?? 0);
  const openTasks = activeTasks.filter((task) => task.status !== "COMPLETED").length;
  const completedTasks = activeTasks.filter((task) => task.status === "COMPLETED").length;
  const todayKey = getWeddingDateKey(new Date(), workspace.timezone);
  const overdueTasks = activeTasks.filter((task) => task.status !== "COMPLETED" && task.dueDate && task.dueDate.toISOString().slice(0, 10) < todayKey).length;
  const formatMoney = (amount: number) => new Intl.NumberFormat("en-IN", { style: "currency", currency: workspace.currency, maximumFractionDigits: 0 }).format(amount);

  return <>
      <div className={styles.content}>
        <section className={styles.welcome} aria-labelledby="overview-title">
          <div className={styles.welcomeText}>
            <p className={styles.eyebrow}>YOUR WEDDING WORKSPACE</p>
            <h1 id="overview-title">Namaste, {greetingName}</h1>
            <p className={styles.welcomeCopy}>A thoughtful place to plan your celebration, together.</p>
          </div>
        </section>

        <section className={styles.celebrationCard} aria-labelledby="celebration-title">
          <div className={styles.celebrationMonogram} aria-hidden="true">{monogram}</div>
          <div className={styles.celebrationDetails}>
            <p className={styles.celebrationEyebrow}>THE WEDDING OF</p>
            <h2 id="celebration-title">{couple}</h2>
            <div className={styles.celebrationMeta}>
              <span><NavIcon name="calendar" />{dateLabel}</span>
              <span><NavIcon name="pin" />{location || "Venue and city not set"}</span>
            </div>
            <a className={styles.celebrationEdit} href="#wedding-settings">Edit wedding details <span aria-hidden="true">↗</span></a>
          </div>
          <div className={styles.countdownBlock}>
            <span className={styles.countdownOrnament} aria-hidden="true">✳</span>
            <strong>{countdown?.value ?? "—"}</strong>
            <span>{countdown?.label ?? "Set your wedding date"}</span>
          </div>
        </section>

        <section className={styles.overviewGrid} aria-label="Planning overview and wedding team">
          <article className={`${styles.panel} ${styles.planningPanel}`}>
            <div className={styles.panelHeading}>
              <div><p className={styles.panelEyebrow}>YOUR CELEBRATION, STEP BY STEP</p><h2>Planning overview</h2></div>
              <span className={styles.planStatus}>Getting started</span>
            </div>
            <p className={styles.planningIntro}>Your planning tools are ready. Open a section to keep moving at your own pace.</p>
            <ol className={styles.planList}>
              <li className={styles.planNext}>
                <span className={styles.planIcon}><NavIcon name="guests" /></span>
                <span className={styles.planCopy}><Link href={`/weddings/${encodeURIComponent(workspace.id)}/guests`}><strong>Guest list & RSVPs</strong></Link><small>Manage guests and their responses.</small></span>
                <span className={styles.planBadge}>OPEN</span>
              </li>
              <li>
                <span className={styles.planIcon}><NavIcon name="events" /></span>
                <span className={styles.planCopy}><Link href={`/weddings/${encodeURIComponent(workspace.id)}/events`}><strong>Events & schedule</strong></Link><small>Plan ceremonies, times, venues, and guest lists.</small></span>
                <span className={styles.planLater}>OPEN</span>
              </li>
              <li>
                <span className={styles.planIcon}><NavIcon name="budget" /></span>
                <span className={styles.planCopy}><Link href={`/weddings/${encodeURIComponent(workspace.id)}/budget`}><strong>Budget & tasks</strong></Link><small>Track spending and share work with your team.</small></span>
                <span className={styles.planLater}>OPEN</span>
              </li>
            </ol>
          </article>

          <article className={`${styles.panel} ${styles.teamPanel}`}>
            <div className={styles.panelHeading}>
              <div><p className={styles.panelEyebrow}>PLAN TOGETHER</p><h2>Your wedding team</h2></div>
              <a className={styles.teamManage} href="#wedding-settings">Manage <span aria-hidden="true">↗</span></a>
            </div>
            <div className={styles.teamCount}><strong>{memberCount}</strong><span>{memberCount === 1 ? "person has" : "people have"} access to this wedding</span></div>
            <ul className={styles.teamList}>
              {workspace.memberships.map((member) => <li key={member.id}>
                <span className={styles.teamAvatar}>{(member.user.name || member.user.email).slice(0, 1).toUpperCase()}</span>
                <span className={styles.teamIdentity}><strong>{member.user.name || "Wedora member"}{member.userId === session.user.id ? " · you" : ""}</strong><small>{member.user.email}</small></span>
                <span className={member.role === "ADMIN" ? styles.adminRole : styles.managerRole}>{member.role === "ADMIN" ? "Admin" : "Manager"}</span>
              </li>)}
            </ul>
            <div className={styles.teamFooter}>
              <span>{adminCount} {adminCount === 1 ? "Admin" : "Admins"} · {managerCount} {managerCount === 1 ? "Manager" : "Managers"}</span>
              {activeInviteCount > 0 && <span>{activeInviteCount} pending {activeInviteCount === 1 ? "invite" : "invites"}</span>}
            </div>
          </article>
        </section>

        <section className={`${styles.overviewGrid} ${styles.planningSnapshot}`} aria-label="Wedding budget and task snapshots">
          <article className={styles.panel}>
            <div className={styles.panelHeading}><div><p className={styles.panelEyebrow}>SPENDING SNAPSHOT</p><h2>Wedding budget</h2></div><Link className={styles.teamManage} href={`/weddings/${encodeURIComponent(workspace.id)}/budget`}>Open <span aria-hidden="true">↗</span></Link></div>
            <div className={styles.teamCount}><strong>{formatMoney(actualSpend)}</strong><span>actual spending · {formatMoney(paidSpend)} paid</span></div>
            <div className={styles.planningMetrics}><span>Budget target <strong>{workspace.budgetLimit ? formatMoney(Number(workspace.budgetLimit.toString())) : "Not set"}</strong></span><span>Unpaid <strong>{formatMoney(Math.max(actualSpend - paidSpend, 0))}</strong></span></div>
          </article>
          <article className={styles.panel}>
            <div className={styles.panelHeading}><div><p className={styles.panelEyebrow}>TEAM CHECKLIST</p><h2>Tasks</h2></div><Link className={styles.teamManage} href={`/weddings/${encodeURIComponent(workspace.id)}/budget`}>Open <span aria-hidden="true">↗</span></Link></div>
            <div className={styles.teamCount}><strong>{openTasks}</strong><span>open · {overdueTasks} overdue</span></div>
            <div className={styles.planningMetrics}><span>Completed <strong>{completedTasks}</strong></span><span>Available to <strong>{workspace.memberships.length} teammates</strong></span></div>
          </article>
        </section>

        <section className={styles.settingsSection} id="wedding-settings" aria-labelledby="settings-title">
          <div className={styles.settingsHeading}><div><p className={styles.panelEyebrow}>WORKSPACE SETTINGS</p><h2 id="settings-title">Wedding details & team</h2><p>Keep the celebration information accurate and invite the people planning with you.</p></div></div>
          <div className={styles.settingsGrid}>
            <article className={styles.settingsCard}>
              <div className={styles.settingsCardTitle}><span className={`${styles.metricIcon} ${styles.iconRose}`}><NavIcon name="settings" /></span><div><h3>Wedding details</h3><p>Names, date, and location for your celebration.</p></div></div>
              <WorkspaceDetailsEditor isAdmin={isAdmin} workspace={{ id: workspace.id, partnerOne: workspace.partnerOne, partnerTwo: workspace.partnerTwo, weddingDate: workspace.weddingDate?.toISOString().slice(0, 10) ?? "", timezone: workspace.timezone, city: workspace.city ?? "", venue: workspace.venue ?? "" }} />
            </article>
            <article className={styles.settingsCard}>
              <div className={styles.settingsCardTitle}><span className={`${styles.metricIcon} ${styles.iconSage}`}><NavIcon name="team" /></span><div><h3>Your wedding team</h3><p>Admins and Managers who can access this workspace.</p></div></div>
              <WorkspaceMembers workspaceId={workspace.id} currentUserId={session.user.id} members={workspace.memberships} isAdmin={isAdmin} />
              {partnerInvitation && <InvitationDelivery workspaceId={workspace.id} invitationId={partnerInvitation.id} email={partnerInvitation.email} status={partnerInvitation.acceptedAt ? "accepted" : partnerInvitation.expiresAt <= now ? "expired" : partnerInvitation.deliveryStatus === "SENT" ? "sent" : "pending"} />}
              {isAdmin && <><InviteManager workspaceId={workspace.id} />{managerInvitations.map((invitation) => <InvitationDelivery key={invitation.id} workspaceId={workspace.id} invitationId={invitation.id} email={invitation.email} role="MANAGER" status={invitation.expiresAt <= now ? "expired" : invitation.deliveryStatus === "SENT" ? "sent" : "pending"} />)}</>}
            </article>
          </div>
        </section>

        <footer className={styles.footer}><span>Wedora</span><span>Your wedding details are private to the people you invite.</span><a href="#overview-title">Back to top ↑</a></footer>
      </div>
  </>;
}

function getWeddingCountdown(weddingDate: Date, timeZone: string) {
  const getKey = (date: Date) => {
    const parts = new Intl.DateTimeFormat("en", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(date);
    const values = Object.fromEntries(parts.map((part) => [part.type, part.value]));
    return `${values.year}-${values.month}-${values.day}`;
  };
  const dateKey = getKey(weddingDate);
  const todayKey = getKey(new Date());
  const delta = Math.round((Date.parse(`${dateKey}T00:00:00Z`) - Date.parse(`${todayKey}T00:00:00Z`)) / 86_400_000);
  if (delta < 0) return { value: String(Math.abs(delta)), label: Math.abs(delta) === 1 ? "day since the wedding" : "days since the wedding" };
  if (delta === 0) return { value: "Today", label: "your celebration day" };
  return { value: String(delta), label: delta === 1 ? "day to your wedding" : "days to your wedding" };
}

function getWeddingDateKey(date: Date, timeZone: string) {
  const parts = new Intl.DateTimeFormat("en", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(date);
  const values = Object.fromEntries(parts.map((part) => [part.type, part.value]));
  return `${values.year}-${values.month}-${values.day}`;
}

