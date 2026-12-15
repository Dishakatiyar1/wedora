"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import styles from "./page.module.css";

export default function AcceptInvitation({ token }: { token: string }) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  async function accept() {
    if (pending) return;
    setPending(true);
    setError("");
    try {
      const response = await fetch("/api/v1/invitations/accept", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token }),
      });
      const result = await response.json().catch(() => null);
      if (!response.ok) throw new Error(result?.error?.message || "We couldn’t accept this invitation. Please try again.");
      if (!result?.data?.workspaceId) throw new Error("The invitation was accepted, but we couldn’t open the wedding workspace.");
      router.push(`/weddings/${encodeURIComponent(result.data.workspaceId)}`);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Something went wrong. Please try again.");
    } finally {
      setPending(false);
    }
  }

  return <div className={styles.accept}>
    {error && <p className={styles.error} role="alert" aria-live="polite">{error}</p>}
    <button className={styles.button} type="button" onClick={accept} disabled={pending}>{pending ? <><span className={styles.spinner} aria-hidden="true" />Joining wedding…</> : "Accept invitation"}</button>
  </div>;
}
