"use client";

import { useState } from "react";
import { authClient } from "@/lib/auth-client";
import styles from "./sign-out-button.module.css";

export default function SignOutButton({ redirectTo = "/" }: { redirectTo?: string }) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  async function signOut() {
    if (pending) return;
    if (!window.confirm("Sign out of Wedora?")) return;
    setPending(true);
    setError("");
    try {
      const result = await authClient.signOut({ fetchOptions: { timeout: 15000 } });
      if (result.error) throw result.error;
      const destination = redirectTo.startsWith("/") && !redirectTo.startsWith("//") ? redirectTo : "/";
      window.location.replace(destination);
    } catch {
      setError("We couldn’t confirm sign-out. Refresh the page to check your session, then try again if needed.");
    } finally {
      setPending(false);
    }
  }

  return (
    <span className={styles.wrap}>
      <button className={styles.button} type="button" onClick={signOut} disabled={pending} aria-busy={pending}>
        <svg aria-hidden="true" viewBox="0 0 20 20" fill="none"><path d="M8 3.5H4.5v13H8M11.5 6l4 4-4 4m4-4H7" /></svg>
        {pending ? "Signing out…" : "Sign out"}
      </button>
      {error && <span className={styles.error} role="alert">{error}</span>}
    </span>
  );
}
