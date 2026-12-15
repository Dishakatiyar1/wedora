"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import styles from "./guest-invitation.module.css";

type Invite = { guestName: string; coupleName: string; weddingDate: string | null; timezone: string; venue: string | null; city: string | null; partySize: number; rsvp: { status: "PENDING" | "ACCEPTED" | "DECLINED"; additionalGuestCount: number; message: string | null; respondedAt: string | null } | null };

export default function GuestInvitation({ token }: { token: string }) {
  const [invite, setInvite] = useState<Invite | null>(null);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const [error, setError] = useState("");
  const [choice, setChoice] = useState<"ACCEPTED" | "DECLINED">("ACCEPTED");
  const [additionalGuestCount, setAdditionalGuestCount] = useState(0);
  const [message, setMessage] = useState("");
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  const load = useCallback(async () => {
    try {
      const response = await fetch(`/api/v1/guest-access/${encodeURIComponent(token)}`, { cache: "no-store" });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error?.message || "We couldn't open this invitation.");
      const data: Invite = result.data;
      setInvite(data);
      if (data.rsvp?.status === "ACCEPTED" || data.rsvp?.status === "DECLINED") setChoice(data.rsvp.status);
      setAdditionalGuestCount(data.rsvp?.status === "ACCEPTED" ? Math.min(data.rsvp.additionalGuestCount, Math.max(0, data.partySize - 1)) : 0);
      setMessage(data.rsvp?.message ?? "");
      setStatus("ready");
    } catch (cause) { setError(cause instanceof Error ? cause.message : "We couldn't open this invitation."); setStatus("error"); }
  }, [token]);
  useEffect(() => { const timer = window.setTimeout(() => { void load(); }, 0); return () => window.clearTimeout(timer); }, [load]);
  async function retryLoad() { setStatus("loading"); setError(""); await load(); }

  async function saveRsvp(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); setSaving(true); setError("");
    try {
      const response = await fetch(`/api/v1/guest-access/${encodeURIComponent(token)}/rsvp`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ status: choice, additionalGuestCount: choice === "ACCEPTED" ? additionalGuestCount : 0, message }) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error?.message || "We couldn't save your response.");
      setInvite((current) => current ? { ...current, rsvp: result.data.rsvp } : current);
      setSaved(true);
    } catch (cause) { setError(cause instanceof Error ? cause.message : "We couldn't save your response."); }
    finally { setSaving(false); }
  }

  if (status === "loading") return <main className={styles.page}><div className={styles.card} aria-live="polite"><span className={styles.mark}>✳</span><p className={styles.eyebrow}>YOUR INVITATION</p><h1>Opening your invitation</h1><p className={styles.copy}>Checking your personal link securely.</p><span className={styles.loader} /></div></main>;
  if (status === "error" || !invite) return <main className={styles.page}><div className={styles.card} role="alert"><span className={styles.mark}>✳</span><p className={styles.eyebrow}>WEDORA · INVITATION</p><h1>This link isn’t available</h1><p className={styles.copy}>{error}</p><button className={styles.secondaryButton} type="button" onClick={() => void retryLoad()}>Try again</button></div></main>;
  const date = invite.weddingDate ? new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "long", year: "numeric", timeZone: invite.timezone }).format(new Date(invite.weddingDate)) : null;
  const place = [invite.venue, invite.city].filter(Boolean).join(", ");

  return <main className={styles.page}>
    <article className={styles.card}>
      <Link href="/" className={styles.brand} aria-label="Wedora home"><span>✳</span> wedora</Link>
      <div className={styles.inviteHead}><p className={styles.eyebrow}>A WEDDING INVITATION</p><h1>{invite.coupleName}</h1><p className={styles.greeting}>Dear {invite.guestName},</p><p className={styles.copy}>We would love to celebrate with you.</p></div>
      <dl className={styles.details}>{date && <div><dt>DATE</dt><dd>{date}</dd></div>}{place && <div><dt>PLACE</dt><dd>{place}</dd></div>}</dl>
      {saved ? <div className={styles.success} role="status"><span>✓</span><div><strong>Thank you for letting us know.</strong><p>{choice === "ACCEPTED" ? "Your hosts will be happy to celebrate with you." : "Your hosts have received your response."}</p><button type="button" className={styles.editResponse} onClick={() => setSaved(false)}>Change my response</button></div></div> : <form onSubmit={saveRsvp}>
        <fieldset className={styles.choiceField}><legend>Can you join us?</legend><label className={choice === "ACCEPTED" ? styles.choiceActive : ""}><input type="radio" name="attendance" value="ACCEPTED" checked={choice === "ACCEPTED"} onChange={() => setChoice("ACCEPTED")} /><span className={styles.choiceIcon}>✓</span><span><strong>Joyfully accept</strong><small>I’ll be there</small></span></label><label className={choice === "DECLINED" ? styles.choiceActive : ""}><input type="radio" name="attendance" value="DECLINED" checked={choice === "DECLINED"} onChange={() => { setChoice("DECLINED"); setAdditionalGuestCount(0); }} /><span className={styles.choiceIcon}>—</span><span><strong>Regretfully decline</strong><small>I can’t make it</small></span></label></fieldset>
        {choice === "ACCEPTED" && invite.partySize > 1 && <label className={styles.field}>How many people are coming with you?<small>Including you, your invitation is for up to {invite.partySize} people.</small><select value={additionalGuestCount} onChange={(event) => setAdditionalGuestCount(Number(event.target.value))}>{Array.from({ length: invite.partySize }, (_, index) => <option key={index} value={index}>{index === 0 ? "Just me" : `Me + ${index} ${index === 1 ? "guest" : "guests"}`}</option>)}</select></label>}
        <label className={styles.field}>A note for the hosts <small>Optional</small><textarea rows={3} maxLength={300} value={message} onChange={(event) => setMessage(event.target.value)} placeholder="Share a note (optional)" /></label>
        {error && <p className={styles.error} role="alert">{error}</p>}
        <button className={styles.primaryButton} type="submit" disabled={saving}>{saving ? "Saving your response…" : invite.rsvp?.respondedAt ? "Update my response" : "Send my response"}</button>
      </form>}
      <p className={styles.privacy}>This personal invitation is intended for {invite.guestName}. Your response is shared with the wedding hosts.</p>
    </article>
    <footer className={styles.footer}>Thoughtful planning for all the days around your day · Wedora</footer>
  </main>;
}
