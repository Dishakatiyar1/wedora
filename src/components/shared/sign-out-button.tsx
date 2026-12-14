"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth-client";
import styles from "./sign-out-button.module.css";

export default function SignOutButton({ redirectTo = "/" }: { redirectTo?: string }) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  async function signOut() {
    if (pending) return;
    setPending(true);
    setError("");
    try {
      const result = await authClient.signOut();
      if (result.error) throw result.error;
      router.replace(redirectTo.startsWith("/") && !redirectTo.startsWith("//") ? redirectTo : "/");
      router.refresh();
    } catch {
      setError("We couldn’t sign you out. Check your connection and try again.");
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
