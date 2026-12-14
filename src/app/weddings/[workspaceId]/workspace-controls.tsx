"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import styles from "./workspace-controls.module.css";

type Member = { id: string; userId: string; role: "ADMIN" | "MANAGER"; user: { name: string; email: string } };
type WorkspaceDetails = { id: string; partnerOne: string | null; partnerTwo: string | null; weddingDate: string; timezone: string; city: string; venue: string };

export function WorkspaceDetailsEditor({ workspace, isAdmin }: { workspace: WorkspaceDetails; isAdmin: boolean }) {
  const router = useRouter();
  const [editing, setEditing] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const form = new FormData(event.currentTarget);
    const payload = {
      partnerOne: String(form.get("partnerOne") ?? "").trim(),
      partnerTwo: String(form.get("partnerTwo") ?? "").trim(),
      weddingDate: String(form.get("weddingDate") ?? ""),
      city: String(form.get("city") ?? "").trim(),
      venue: String(form.get("venue") ?? "").trim(),
    };
    setPending(true);
    setError("");
    setSuccess("");
    try {
      const response = await fetch(`/api/v1/workspaces/${encodeURIComponent(workspace.id)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const result = await response.json().catch(() => null);
      if (!response.ok) throw new Error(result?.error?.message || "We couldn’t save those changes. Please try again.");
      setEditing(false);
      setSuccess("Wedding details updated.");
      router.refresh();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "We couldn’t save those changes. Please try again.");
    } finally {
      setPending(false);
    }
  }

  return <section className={styles.detailsSection} aria-label="Wedding details">
    <div className={styles.detailsHeading}><div><span className={styles.label}>WEDDING DETAILS</span><p>Names, date, and location for your celebration.</p></div>{isAdmin && !editing && <button className={styles.editButton} type="button" onClick={() => { setError(""); setSuccess(""); setEditing(true); }}>Edit details</button>}</div>
    {editing ? <form className={styles.form} onSubmit={save}>
      <div className={styles.formGrid}>
        <label>Partner 1<input name="partnerOne" defaultValue={workspace.partnerOne ?? ""} minLength={2} maxLength={100} required /></label>
        <label>Partner 2<input name="partnerTwo" defaultValue={workspace.partnerTwo ?? ""} minLength={2} maxLength={100} required /></label>
        <label>Wedding date<input name="weddingDate" type="date" defaultValue={workspace.weddingDate} /></label>
        <label>City <span>(optional)</span><input name="city" defaultValue={workspace.city} maxLength={120} /></label>
        <label>Venue <span>(optional)</span><input name="venue" defaultValue={workspace.venue} maxLength={160} /></label>
      </div>
      {error && <p className={styles.error} role="alert">{error}</p>}
      <div className={styles.actions}><button className={styles.cancel} type="button" disabled={pending} onClick={() => setEditing(false)}>Cancel</button><button className={styles.save} type="submit" disabled={pending}>{pending ? "Saving…" : "Save changes"}</button></div>
    </form> : <div className={styles.detailValues}>
      <div><span>Wedding date</span><strong>{workspace.weddingDate ? new Intl.DateTimeFormat("en-IN", { dateStyle: "long", timeZone: workspace.timezone }).format(new Date(`${workspace.weddingDate}T00:00:00.000Z`)) : "Not set"}</strong></div>
      {(workspace.city || workspace.venue) && <div><span>Location</span><strong>{[workspace.venue, workspace.city].filter(Boolean).join(", ")}</strong></div>}
    </div>}
    {success && <p className={styles.success} role="status">{success}</p>}
  </section>;
}

export function WorkspaceMembers({ workspaceId, currentUserId, members, isAdmin }: { workspaceId: string; currentUserId: string; members: Member[]; isAdmin: boolean }) {
  const router = useRouter();
  const [pendingId, setPendingId] = useState("");
  const [error, setError] = useState("");

  async function remove(member: Member) {
    const label = member.user.name || member.user.email;
    if (!window.confirm(`Remove ${label} from this wedding workspace? They will lose access immediately. Their Wedora account will remain.`)) return;
    setError("");
    setPendingId(member.id);
    try {
      const response = await fetch(`/api/v1/workspaces/${encodeURIComponent(workspaceId)}/members/${encodeURIComponent(member.id)}`, { method: "DELETE" });
      const result = response.status === 204 ? null : await response.json().catch(() => null);
      if (!response.ok) throw new Error(result?.error?.message || "We couldn’t remove this member. Please try again.");
      if (member.userId === currentUserId) {
        router.replace("/weddings");
        router.refresh();
      } else {
        router.refresh();
      }
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "We couldn’t remove this member. Please try again.");
    } finally {
      setPendingId("");
    }
  }

  return <>
    <ul className={styles.memberList}>{members.map((member) => <li key={member.id}>
        <span className={styles.avatar}>{(member.user.name || member.user.email).slice(0, 1).toUpperCase()}</span>
        <span className={styles.identity}><strong>{member.user.name || "Wedora member"}</strong><small>{member.user.email}</small></span>
        <em>{member.role === "ADMIN" ? "Admin" : "Manager"}{member.userId === currentUserId ? " · you" : ""}</em>
        {isAdmin && (member.role === "ADMIN" ? <span className={styles.requiredAdmin}>Protected</span> : <button className={styles.remove} type="button" disabled={!!pendingId} onClick={() => remove(member)}>{pendingId === member.id ? "Removing…" : "Remove"}</button>)}
      </li>)}</ul>
    <p className={styles.memberHint}>Admins can’t be removed. Removing a Manager takes away their access to this wedding, but keeps their Wedora account.</p>
    {error && <p className={styles.error} role="alert">{error}</p>}
  </>;
}

export function InviteManager({ workspaceId }: { workspaceId: string }) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function invite(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    setPending(true);
    setError("");
    setMessage("");
    try {
      const response = await fetch(`/api/v1/workspaces/${encodeURIComponent(workspaceId)}/invitations`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const result = await response.json().catch(() => null);
      if (!response.ok) throw new Error(result?.error?.message || "We couldn’t create the invitation. Please try again.");
      setEmail("");
      setMessage(result?.warning?.message || `Manager invitation sent to ${email}.`);
      router.refresh();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "We couldn’t create the invitation. Please try again.");
    } finally {
      setPending(false);
    }
  }

  return <section className={styles.inviteSection} aria-labelledby="invite-manager-heading">
    <h3 id="invite-manager-heading">Invite a Manager</h3>
    <p>Managers can help with guests, events, and day-to-day planning.</p>
    <form className={styles.inviteForm} onSubmit={invite}>
      <label className={styles.visuallyHidden} htmlFor="manager-email">Email address</label>
      <input id="manager-email" type="email" autoComplete="email" maxLength={254} required placeholder="name@example.com" value={email} onChange={(event) => setEmail(event.target.value)} />
      <button type="submit" disabled={pending}>{pending ? "Sending…" : "Send invite"}</button>
    </form>
    {message && <p className={styles.success} role="status">{message}</p>}
    {error && <p className={styles.error} role="alert">{error}</p>}
  </section>;
}
