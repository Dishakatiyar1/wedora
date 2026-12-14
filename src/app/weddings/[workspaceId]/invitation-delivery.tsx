"use client";

import { useState } from "react";
import styles from "./workspace.module.css";

export default function InvitationDelivery({ workspaceId, invitationId, email, status, role = "ADMIN" }: { workspaceId: string; invitationId: string; email: string; status: "accepted" | "sent" | "pending" | "expired"; role?: "ADMIN" | "MANAGER" }) {
  const [current, setCurrent] = useState(status);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  async function resend() {
    if (pending) return;
    setPending(true);
    setError("");
    try {
      const response = await fetch(`/api/v1/workspaces/${encodeURIComponent(workspaceId)}/invitations/${encodeURIComponent(invitationId)}/resend`, { method: "POST" });
      const result = await response.json().catch(() => null);
      if (!response.ok) throw new Error(result?.error?.message || "The invitation couldn’t be sent. Try again.");
      setCurrent("sent");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "The invitation couldn’t be sent. Try again.");
    } finally {
      setPending(false);
    }
  }

  return <div className={styles.invitation}>
    <div><strong>{role === "ADMIN" ? "Partner Admin invitation" : "Manager invitation"}</strong><small>{email}</small><span className={current === "accepted" ? styles.accepted : current === "sent" ? styles.sent : styles.pending}>{current === "accepted" ? "Accepted" : current === "sent" ? "Email sent · awaiting acceptance" : current === "expired" ? "Expired · renew to resend" : "Not sent"}</span></div>
    {current !== "accepted" && <button type="button" onClick={resend} disabled={pending}>{pending ? "Sending…" : current === "sent" || current === "expired" ? "Resend email" : "Send invitation"}</button>}
    {error && <p className={styles.deliveryError} role="alert">{error}</p>}
  </div>;
}
