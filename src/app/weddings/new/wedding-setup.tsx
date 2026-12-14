"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import SignOutButton from "@/components/shared/sign-out-button";
import styles from "./wedding-setup.module.css";

type CreatedWedding = { id: string; name: string; invitation: { id: string; status: "sent" | "failed" } };

export default function WeddingSetup({ userEmail }: { userEmail: string }) {
  const router = useRouter();
  const [step, setStep] = useState(1);
  const [pending, setPending] = useState(false);
  const [retrying, setRetrying] = useState(false);
  const [error, setError] = useState("");
  const [warning, setWarning] = useState("");
  const [wedding, setWedding] = useState<CreatedWedding | null>(null);

  function continueToInvite(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    const form = new FormData(event.currentTarget);
    const one = String(form.get("partnerOne") ?? "").trim();
    const two = String(form.get("partnerTwo") ?? "").trim();
    const date = String(form.get("weddingDate") ?? "");
    const city = String(form.get("city") ?? "").trim();
    const venue = String(form.get("venue") ?? "").trim();
    if (one.length < 2 || one.length > 100 || two.length < 2 || two.length > 100) return setError("Enter both partner names using 2 to 100 characters.");
    const parsedDate = new Date(`${date}T00:00:00.000Z`);
    if (!date || Number.isNaN(parsedDate.getTime()) || parsedDate.toISOString().slice(0, 10) !== date) return setError("Choose a valid wedding date.");
    if (city.length > 120 || venue.length > 160) return setError("City must be 120 characters or fewer and venue 160 characters or fewer.");
    setStep(2);
  }

  async function createWedding(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    setError("");
    setWarning("");
    setPending(true);
    const form = new FormData(event.currentTarget);
    const payload = {
      partnerOne: String(form.get("partnerOne") ?? "").trim(),
      partnerTwo: String(form.get("partnerTwo") ?? "").trim(),
      weddingDate: String(form.get("weddingDate") ?? ""),
      city: String(form.get("city") ?? "").trim(),
      venue: String(form.get("venue") ?? "").trim(),
      partnerEmail: String(form.get("partnerEmail") ?? "").trim(),
    };
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(payload.partnerEmail) || payload.partnerEmail.length > 254) {
      setError("Enter a valid email for the Admin invitation.");
      setPending(false);
      return;
    }
    if (payload.partnerEmail.toLowerCase() === userEmail.toLowerCase()) {
      setError("Use a different email for the second Admin invitation.");
      setPending(false);
      return;
    }

    try {
      const response = await fetch("/api/v1/workspaces", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const result = await response.json().catch(() => null);
      if (!response.ok) throw new Error(result?.error?.message || "We couldn’t create the wedding. Please check the details and try again.");
      const created = result?.data as CreatedWedding | undefined;
      if (!created?.id || !created.invitation?.id) throw new Error("The wedding was created, but we couldn’t confirm the invitation status. Refresh the page before trying again.");
      setWedding(created);
      if (result.warning?.message) setWarning(result.warning.message);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Something went wrong while creating the wedding. Please try again.");
    } finally {
      setPending(false);
    }
  }

  async function resendInvitation() {
    if (!wedding || retrying) return;
    setRetrying(true);
    setError("");
    setWarning("");
    try {
      const response = await fetch(`/api/v1/workspaces/${encodeURIComponent(wedding.id)}/invitations/${encodeURIComponent(wedding.invitation.id)}/resend`, { method: "POST" });
      const result = await response.json().catch(() => null);
      if (!response.ok) throw new Error(result?.error?.message || "The invitation could not be sent. Please try again.");
      setWedding({ ...wedding, invitation: { ...wedding.invitation, status: "sent" } });
    } catch (caught) {
      setWarning(caught instanceof Error ? caught.message : "The invitation could not be sent. Please try again.");
    } finally {
      setRetrying(false);
    }
  }

  return (
    <main className={styles.page}>
      <header className={styles.topbar}><Link className={styles.brand} href="/">✳ <span>wedora</span></Link><SignOutButton /></header>
      <section className={styles.card} aria-labelledby="setup-title">
        <div className={styles.mark} aria-hidden="true">✳</div>
        {!wedding ? <>
          <p className={styles.eyebrow}>WEDDING SETUP · STEP {step} OF 2</p>
          <h1 id="setup-title">{step === 1 ? "Tell us about the wedding" : "Invite your partner as Admin"}</h1>
          <p className={styles.intro}>{step === 1 ? "Add the essentials now. You can update these details later." : "Your partner will get full control of this wedding workspace. They’ll need to sign in or create an account with this email to accept."}</p>
          <form noValidate suppressHydrationWarning onSubmit={step === 1 ? continueToInvite : createWedding} aria-busy={pending}>
            <div hidden={step !== 1}>
              <div className={styles.nameGrid}>
                <label>Partner 1 name<input suppressHydrationWarning name="partnerOne" autoComplete="given-name" placeholder="e.g. Aanya Sharma" minLength={2} maxLength={100} required /></label>
                <label>Partner 2 name<input suppressHydrationWarning name="partnerTwo" autoComplete="off" placeholder="e.g. Rohan Mehta" minLength={2} maxLength={100} required /></label>
              </div>
              <label>Main wedding date<input suppressHydrationWarning name="weddingDate" type="date" required /></label>
              <div className={styles.nameGrid}>
                <label>City <span className={styles.optional}>(optional)</span><input suppressHydrationWarning name="city" placeholder="e.g. Jaipur" maxLength={120} /></label>
                <label>Venue <span className={styles.optional}>(optional)</span><input suppressHydrationWarning name="venue" placeholder="e.g. Samode Palace" maxLength={160} /></label>
              </div>
            </div>
            {step === 2 && <>
              <label>Partner’s email address<input suppressHydrationWarning name="partnerEmail" type="email" autoComplete="email" placeholder="partner@example.com" maxLength={254} required /></label>
              <div className={styles.roleNote}><strong>Admin access</strong><span>Admins can manage wedding details, members, and settings.</span></div>
            </>}
            {error && <p className={styles.error} role="alert" aria-live="polite">{error}</p>}
            {warning && <p className={styles.warning} role="alert" aria-live="polite">{warning}</p>}
            <div className={styles.actions}>
              {step === 2 && <button suppressHydrationWarning className={styles.back} type="button" onClick={() => { setError(""); setStep(1); }} disabled={pending}>Back</button>}
              <button suppressHydrationWarning className={styles.submit} type="submit" disabled={pending}>
                {pending ? <><span className={styles.spinner} aria-hidden="true" />Creating your wedding…</> : step === 1 ? <>Continue to Admin invite <span aria-hidden="true">→</span></> : <>Create wedding &amp; send invite <span aria-hidden="true">→</span></>}
              </button>
            </div>
          </form>
          <p className={styles.signedIn}>Signed in as {userEmail}</p>
        </> : <>
          <p className={styles.eyebrow}>YOUR WEDDING SPACE</p>
          <h1 id="setup-title">{wedding.name} is ready</h1>
          {wedding.invitation.status === "sent" ? <p className={styles.success} role="status">The Admin invitation email was sent. Your partner can accept it from their inbox.</p> : <p className={styles.warning} role="alert">{warning || "The wedding is saved, but the invitation has not been sent yet."}</p>}
          {wedding.invitation.status === "failed" && <button type="button" className={styles.secondary} disabled={retrying} onClick={resendInvitation}>{retrying ? "Sending invitation…" : "Retry Admin invitation"}</button>}
          <button type="button" className={styles.submit} onClick={() => router.push(`/weddings/${encodeURIComponent(wedding.id)}`)}>Open wedding workspace <span aria-hidden="true">→</span></button>
        </>}
      </section>
      <p className={styles.privacy}>Your wedding details are private to the people you invite.</p>
    </main>
  );
}
