"use client";

import { useRef, type ReactNode } from "react";
import Link, { useLinkStatus } from "next/link";
import { usePathname, useRouter } from "next/navigation";
import DismissibleDetails from "@/components/shared/dismissible-details";
import SignOutButton from "@/components/shared/sign-out-button";
import styles from "./workspace.module.css";

export type WorkspaceSection = "overview" | "guests" | "events" | "invitations" | "budget" | "vendors" | "website" | "gallery" | "activity";

function WorkspaceNavLink({ children, ...props }: { href: string; className?: string; "aria-current"?: "page"; children: ReactNode }) {
  const router = useRouter();
  const prefetched = useRef<{ href: string; at: number } | null>(null);
  function prepare() {
    const href = props.href.split("#")[0];
    if (prefetched.current?.href === href && Date.now() - prefetched.current.at < 15_000) return;
    prefetched.current = { href, at: Date.now() };
    router.prefetch(href, { kind: "full" });
  }
  return <Link {...props} onMouseEnter={prepare} onFocus={prepare} onTouchStart={prepare}>
    {children}<NavigationIndicator />
  </Link>;
}

function NavigationIndicator() {
  const { pending } = useLinkStatus();
  return pending ? <span className={styles.navPending} role="status" aria-label="Opening page" /> : null;
}

type WorkspaceShellProps = {
  workspaceId: string;
  couple: string;
  userName: string;
  userEmail: string;
  role: "ADMIN" | "MANAGER";
  children: ReactNode;
};

export function WorkspaceShell({ workspaceId, couple, userName, userEmail, role, children }: WorkspaceShellProps) {
  const workspaceUrl = `/weddings/${encodeURIComponent(workspaceId)}`;
  const section = usePathname()?.split("/")[3];
  const active: WorkspaceSection = section === "guests" || section === "events" || section === "invitations" || section === "budget" || section === "vendors" || section === "website" || section === "gallery" || section === "activity" ? section : "overview";
  const activeLabel = active === "overview" ? "Overview" : active === "guests" ? "Guests" : active === "events" ? "Events" : active === "invitations" ? "Invitations" : active === "budget" ? "Budget & tasks" : active === "website" ? "Wedding website" : active === "gallery" ? "Gallery" : active === "activity" ? "Activity" : "Vendors";
  const roleLabel = role === "ADMIN" ? "Admin" : "Manager";

  return <div className={styles.appShell}>
    <aside className={styles.sidebar} aria-label="Wedding workspace navigation">
      <Brand />
      <WorkspaceIdentity couple={couple} />
      <nav className={styles.sideNav}>
        <p className={styles.navCaption}>WORKSPACE</p>
        <WorkspaceNavLink href={workspaceUrl} className={`${styles.navItem} ${active === "overview" ? styles.navActive : ""}`} aria-current={active === "overview" ? "page" : undefined}><NavIcon name="overview" /><span>Overview</span></WorkspaceNavLink>
        <p className={styles.navCaption}>PLANNING</p>
        <WorkspaceNavLink href={`${workspaceUrl}/guests`} className={`${styles.navItem} ${active === "guests" ? styles.navActive : ""}`} aria-current={active === "guests" ? "page" : undefined}><NavIcon name="guests" /><span>Guests</span></WorkspaceNavLink>
        <WorkspaceNavLink href={`${workspaceUrl}/events`} className={`${styles.navItem} ${active === "events" ? styles.navActive : ""}`} aria-current={active === "events" ? "page" : undefined}><NavIcon name="events" /><span>Events</span></WorkspaceNavLink>
        <WorkspaceNavLink href={`${workspaceUrl}/invitations`} className={`${styles.navItem} ${active === "invitations" ? styles.navActive : ""}`} aria-current={active === "invitations" ? "page" : undefined}><NavIcon name="invitations" /><span>Invitations</span></WorkspaceNavLink>
        <WorkspaceNavLink href={`${workspaceUrl}/budget`} className={`${styles.navItem} ${active === "budget" ? styles.navActive : ""}`} aria-current={active === "budget" ? "page" : undefined}><NavIcon name="budget" /><span>Budget & tasks</span></WorkspaceNavLink>
        <p className={styles.navCaption}>WEDDING</p>
        <WorkspaceNavLink href={`${workspaceUrl}/website`} className={`${styles.navItem} ${active === "website" ? styles.navActive : ""}`} aria-current={active === "website" ? "page" : undefined}><NavIcon name="website" /><span>Wedding website</span></WorkspaceNavLink>
        <WorkspaceNavLink href={`${workspaceUrl}/vendors`} className={`${styles.navItem} ${active === "vendors" ? styles.navActive : ""}`} aria-current={active === "vendors" ? "page" : undefined}><NavIcon name="vendors" /><span>Vendors</span></WorkspaceNavLink>
        <WorkspaceNavLink href={`${workspaceUrl}/gallery`} className={`${styles.navItem} ${active === "gallery" ? styles.navActive : ""}`} aria-current={active === "gallery" ? "page" : undefined}><NavIcon name="gallery" /><span>Gallery</span></WorkspaceNavLink>
        <WorkspaceNavLink href={`${workspaceUrl}/activity`} className={`${styles.navItem} ${active === "activity" ? styles.navActive : ""}`} aria-current={active === "activity" ? "page" : undefined}><NavIcon name="activity" /><span>Activity</span></WorkspaceNavLink>
        <p className={styles.navCaption}>MANAGE</p>
        <WorkspaceNavLink href={`${workspaceUrl}#wedding-settings`} className={styles.navItem}><NavIcon name="settings" /><span>Wedding settings</span></WorkspaceNavLink>
      </nav>
      <SidebarFooter name={userName} role={roleLabel} />
    </aside>

    <div className={styles.mobileTopbar}>
      <Brand />
      <DismissibleDetails className={styles.mobileMenu} label="Open workspace menu" trigger={<><span></span><span></span><span></span></>}>
        <div className={styles.mobileMenuPanel}>
          <div className={styles.mobileMenuUser}><strong>{couple}</strong><span>{roleLabel} workspace</span></div>
          <Link href={workspaceUrl} aria-current={active === "overview" ? "page" : undefined}>Overview</Link>
          <div className={styles.mobileFeatureList} aria-label="Wedding planning">
            <span className={styles.mobileMenuGroup}>PLANNING</span>
            <WorkspaceNavLink href={`${workspaceUrl}/guests`} className={`${styles.navItem} ${active === "guests" ? styles.navActive : ""}`} aria-current={active === "guests" ? "page" : undefined}><NavIcon name="guests" /><span>Guests</span></WorkspaceNavLink>
            <WorkspaceNavLink href={`${workspaceUrl}/events`} className={`${styles.navItem} ${active === "events" ? styles.navActive : ""}`} aria-current={active === "events" ? "page" : undefined}><NavIcon name="events" /><span>Events</span></WorkspaceNavLink>
            <WorkspaceNavLink href={`${workspaceUrl}/invitations`} className={`${styles.navItem} ${active === "invitations" ? styles.navActive : ""}`} aria-current={active === "invitations" ? "page" : undefined}><NavIcon name="invitations" /><span>Invitations</span></WorkspaceNavLink>
            <WorkspaceNavLink href={`${workspaceUrl}/budget`} className={`${styles.navItem} ${active === "budget" ? styles.navActive : ""}`} aria-current={active === "budget" ? "page" : undefined}><NavIcon name="budget" /><span>Budget & tasks</span></WorkspaceNavLink>
            <span className={styles.mobileMenuGroup}>WEDDING</span>
            <WorkspaceNavLink href={`${workspaceUrl}/website`} className={`${styles.navItem} ${active === "website" ? styles.navActive : ""}`} aria-current={active === "website" ? "page" : undefined}><NavIcon name="website" /><span>Wedding website</span></WorkspaceNavLink>
            <WorkspaceNavLink href={`${workspaceUrl}/vendors`} className={`${styles.navItem} ${active === "vendors" ? styles.navActive : ""}`} aria-current={active === "vendors" ? "page" : undefined}><NavIcon name="vendors" /><span>Vendors</span></WorkspaceNavLink>
            <WorkspaceNavLink href={`${workspaceUrl}/gallery`} className={`${styles.navItem} ${active === "gallery" ? styles.navActive : ""}`} aria-current={active === "gallery" ? "page" : undefined}><NavIcon name="gallery" /><span>Gallery</span></WorkspaceNavLink>
            <WorkspaceNavLink href={`${workspaceUrl}/activity`} className={`${styles.navItem} ${active === "activity" ? styles.navActive : ""}`} aria-current={active === "activity" ? "page" : undefined}><NavIcon name="activity" /><span>Activity</span></WorkspaceNavLink>
          </div>
          <Link href={`${workspaceUrl}#wedding-settings`}>Wedding settings</Link>
          <SignOutButton />
        </div>
      </DismissibleDetails>
    </div>

    <main className={styles.main}>
      <header className={styles.topbar}>
        <span className={styles.breadcrumb}>Your wedding / <strong>{activeLabel}</strong></span>
        <div className={styles.topbarMeta}><span className={styles.roleBadge}>{roleLabel}</span><span className={styles.topbarEmail}>{userEmail}</span><SignOutButton /></div>
      </header>
      {children}
    </main>
  </div>;
}

function Brand() {
  return <Link className={styles.brand} href="/" aria-label="Wedora home"><span className={styles.brandMark}>✳</span><span>wedora</span></Link>;
}

function WorkspaceIdentity({ couple }: { couple: string }) {
  return <div className={styles.workspaceSwitch}>
    <span className={styles.workspaceAvatar} aria-hidden="true">{couple.slice(0, 1).toUpperCase()}</span>
    <span className={styles.workspaceLabel}><strong>{couple}</strong><small>Wedding workspace</small></span>
  </div>;
}

function SidebarFooter({ name, role }: { name: string; role: string }) {
  return <div className={styles.sidebarFooter}>
    <div className={styles.userAvatar} aria-hidden="true">{name.slice(0, 1).toUpperCase()}</div>
    <span className={styles.userLabel}><strong>{name}</strong><small>{role}</small></span>
  </div>;
}

type IconName = "overview" | "guests" | "events" | "invitations" | "budget" | "website" | "gallery" | "settings" | "calendar" | "pin" | "team" | "tasks" | "vendors" | "activity";

export function NavIcon({ name }: { name: IconName }) {
  const paths: Record<IconName, ReactNode> = {
    overview: <><rect x="3" y="3" width="7" height="7" rx="1.2" /><rect x="14" y="3" width="7" height="7" rx="1.2" /><rect x="3" y="14" width="7" height="7" rx="1.2" /><rect x="14" y="14" width="7" height="7" rx="1.2" /></>,
    guests: <><path d="M16 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" /><circle cx="10" cy="7" r="4" /><path d="M20 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" /></>,
    events: <><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M16 3v4M8 3v4M3 10h18" /></>,
    invitations: <><rect x="3" y="5" width="18" height="14" rx="2" /><path d="m3 7 9 6 9-6" /></>,
    budget: <><path d="M12 2v20M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6" /></>,
    website: <><circle cx="12" cy="12" r="9" /><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18" /></>,
    gallery: <><rect x="3" y="3" width="18" height="18" rx="2" /><circle cx="8.5" cy="8.5" r="1.5" /><path d="m21 15-5-5L5 21" /></>,
    settings: <><circle cx="12" cy="12" r="3" /><path d="m19.4 15 .1.1 1.4 1.1-1.4 2.4-1.7-.7a8 8 0 0 1-1.6.9l-.3 1.8h-2.8l-.3-1.8a8 8 0 0 1-1.6-.9l-1.7.7-1.4-2.4 1.4-1.1a7 7 0 0 1 0-1.9l-1.4-1.1 1.4-2.4 1.7.7a8 8 0 0 1 1.6-.9l.3-1.8h2.8l.3 1.8a8 8 0 0 1 1.6.9l1.7-.7 1.4 2.4-1.4 1.1a7 7 0 0 1-.1 1.8Z" transform="translate(-1 -1)" /></>,
    calendar: <><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M16 3v4M8 3v4M3 10h18" /></>,
    pin: <><path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z" /><circle cx="12" cy="10" r="2.5" /></>,
    team: <><circle cx="9" cy="8" r="3" /><path d="M3 20v-1a6 6 0 0 1 12 0v1M16 5.5a3 3 0 0 1 0 5.8M18 14a5 5 0 0 1 3 4.6V20" /></>,
    tasks: <><path d="m4 12 5 5L20 6" /><path d="M20 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11" /></>,
    vendors: <><path d="M3 8h18l-1.5 12h-15L3 8Z" /><path d="M8 8a4 4 0 0 1 8 0M9 13v2M15 13v2" /></>,
    activity: <><path d="M3 12h4l3-8 4 16 3-8h4" /></>,
  };
  return <svg className={styles.navIcon} aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round">{paths[name]}</svg>;
}
