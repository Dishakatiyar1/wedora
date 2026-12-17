"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import styles from "./invitations.module.css";

type Delivery = { id: string; email: string; type: "INITIAL_INVITATION" | "RSVP_REMINDER"; status: "PENDING" | "SENT" | "FAILED"; failureReason: string | null; createdAt: string; sentAt: string | null; guest: { id: string; fullName: string; email: string | null; rsvp: { status: "PENDING" | "ACCEPTED" | "DECLINED" } | null } };
type Filter = "ALL" | "SENT" | "FAILED" | "PENDING";

export default function InvitationsPage({ workspaceId, couple }: { workspaceId: string; couple: string }) {
  const [deliveries, setDeliveries] = useState<Delivery[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Filter>("ALL");
  const [sendingId, setSendingId] = useState("");
  const [toast, setToast] = useState("");
  const [limited, setLimited] = useState(false);

  const load = useCallback(async (showLoading = true) => {
    if (showLoading) setLoading(true);
    try {
      const response = await fetch(`/api/v1/workspaces/${encodeURIComponent(workspaceId)}/guest-invitations`, { cache: "no-store" });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error?.message || "We couldn't load invitation history.");
      setDeliveries(result.data.deliveries); setLimited(result.data.limited); setError("");
    } catch (cause) { setError(cause instanceof Error ? cause.message : "We couldn't load invitation history."); }
    finally { setLoading(false); }
  }, [workspaceId]);
  useEffect(() => { const timer = window.setTimeout(() => { void load(false); }, 0); return () => window.clearTimeout(timer); }, [load]);
  useEffect(() => { if (!toast) return; const timer = window.setTimeout(() => setToast(""), 3500); return () => window.clearTimeout(timer); }, [toast]);

  const counts = useMemo(() => ({ sent: deliveries.filter((item) => item.status === "SENT").length, failed: deliveries.filter((item) => item.status === "FAILED").length, pending: deliveries.filter((item) => item.status === "PENDING").length }), [deliveries]);
  const visible = useMemo(() => deliveries.filter((item) => (filter === "ALL" || item.status === filter) && (!query || `${item.guest.fullName} ${item.email}`.toLocaleLowerCase().includes(query.toLocaleLowerCase()))), [deliveries, filter, query]);

  async function resend(delivery: Delivery) {
    if (!delivery.guest.email) { setToast("Add an email address to this guest before resending."); return; }
    if (!window.confirm(`Send a new invitation link to ${delivery.guest.fullName} at ${delivery.guest.email}? Their previous link will stop working.`)) return;
    setSendingId(delivery.guest.id);
    try {
      const response = await fetch(`/api/v1/workspaces/${encodeURIComponent(workspaceId)}/invitations/send`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ guestIds: [delivery.guest.id] }) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error?.message || "We couldn't resend this invitation.");
      const outcome = result.data.results[0];
      setToast(outcome?.message || "Invitation request completed."); await load(false);
    } catch (cause) { setToast(cause instanceof Error ? cause.message : "We couldn't resend this invitation."); }
    finally { setSendingId(""); }
  }

  return <div className={styles.page}>
    <div className={styles.header}><div><p className={styles.kicker}>YOUR WEDDING · {couple.toUpperCase()}</p><h1>Invitations</h1><p>Send personal RSVP links and keep track of email delivery.</p></div><Link className={styles.primary} href={`/weddings/${encodeURIComponent(workspaceId)}/guests`}>Choose guests <span>↗</span></Link></div>
    <section className={styles.stats} aria-label="Invitation delivery summary"><Stat label="Sent" value={counts.sent} tone="sent" /><Stat label="Failed" value={counts.failed} tone="failed" /><Stat label="In progress" value={counts.pending} tone="pending" /></section>
    <section className={styles.panel} aria-labelledby="history-heading"><div className={styles.panelHeader}><div><h2 id="history-heading">Delivery history</h2><p>{loading ? "Checking recent delivery attempts…" : `${visible.length} ${visible.length === 1 ? "delivery" : "deliveries"}${limited ? " · latest 200 shown" : ""}`}</p></div></div>
      <div className={styles.toolbar}><label className={styles.search}><span aria-hidden="true">⌕</span><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search guest or email" aria-label="Search guest invitation history" /></label><div className={styles.filters} aria-label="Filter delivery status">{(["ALL", "SENT", "FAILED", "PENDING"] as Filter[]).map((item) => <button key={item} type="button" className={filter === item ? styles.filterActive : styles.filter} onClick={() => setFilter(item)} aria-pressed={filter === item}>{item === "ALL" ? "All" : item === "PENDING" ? "In progress" : item[0] + item.slice(1).toLowerCase()}</button>)}</div></div>
      {error ? <div className={styles.empty} role="alert"><strong>Delivery history unavailable</strong><p>{error}</p><button type="button" className={styles.secondary} onClick={() => void load()}>Try again</button></div> : loading ? <div className={styles.skeleton} aria-busy="true" aria-label="Loading delivery history"><span/><span/><span/></div> : deliveries.length === 0 ? <div className={styles.empty}><span className={styles.emptyMark}>✳</span><h3>No guest invitations sent yet</h3><p>Choose guests with email addresses to send their personal RSVP links.</p><Link className={styles.secondary} href={`/weddings/${encodeURIComponent(workspaceId)}/guests`}>Go to guest list</Link></div> : visible.length === 0 ? <div className={styles.empty}><h3>No matching invitations</h3><p>Try a different search or status filter.</p></div> : <div className={styles.tableWrap}><table><thead><tr><th>Guest</th><th>Email sent to</th><th>Type</th><th>Status</th><th>Sent / attempted</th><th>RSVP</th><th><span className={styles.srOnly}>Actions</span></th></tr></thead><tbody>{visible.map((item) => <tr key={item.id}><td><strong>{item.guest.fullName}</strong></td><td data-label="Email">{item.email}</td><td data-label="Type">{item.type === "INITIAL_INVITATION" ? "Invitation" : "Reminder"}</td><td data-label="Status"><DeliveryStatus status={item.status} reason={item.failureReason} /></td><td data-label="Sent / attempted">{new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit" }).format(new Date(item.sentAt || item.createdAt))}</td><td data-label="RSVP">{item.guest.rsvp?.status === "ACCEPTED" ? "Confirmed" : item.guest.rsvp?.status === "DECLINED" ? "Declined" : "Awaiting"}</td><td><button className={styles.resend} type="button" disabled={sendingId === item.guest.id || !item.guest.email} onClick={() => void resend(item)}>{sendingId === item.guest.id ? "Sending…" : "Resend"}</button></td></tr>)}</tbody></table></div>}
      <p className={styles.note}>Resending creates a new personal link and immediately invalidates the previous one. Failed attempts can be retried here.</p>
    </section>
    {toast && <div className={styles.toast} role="status">{toast}</div>}
  </div>;
}

function Stat({ label, value, tone }: { label: string; value: number; tone: "sent" | "failed" | "pending" }) { return <article className={styles.stat}><span className={`${styles.statDot} ${styles[tone]}`} /><span><small>{label}</small><strong>{value.toLocaleString()}</strong></span></article>; }
function DeliveryStatus({ status, reason }: { status: Delivery["status"]; reason: string | null }) { const label = status === "SENT" ? "Sent" : status === "FAILED" ? "Failed" : "In progress"; return <span className={`${styles.status} ${styles[status.toLowerCase()]}`} title={reason || undefined}><i/>{label}</span>; }
