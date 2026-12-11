"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { authClient } from "@/lib/auth-client";
import styles from "./auth.module.css";

type Mode = "sign-up" | "sign-in" | "forgot-password";

const content = {
  "sign-up": { eyebrow: "YOUR WEDDING, YOUR WAY", title: "Create your account", intro: "Start a private space for your wedding plans.", action: "Create account" },
  "sign-in": { eyebrow: "WELCOME BACK", title: "Sign in to Wedora", intro: "Pick up where you left off with your plans.", action: "Sign in" },
  "forgot-password": { eyebrow: "ACCOUNT HELP", title: "Reset your password", intro: "Enter your account email and we’ll send a reset link if an account matches.", action: "Send reset link" },
} as const;

function errorMessage(error: unknown) {
  return error instanceof Error ? error.message : "Something went wrong. Please try again.";
}

export default function AuthForm({ mode }: { mode: Mode }) {
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const [complete, setComplete] = useState(false);
  const copy = content[mode];

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");
    setError("");
    setPending(true);

    const form = new FormData(event.currentTarget);
    const email = String(form.get("email") ?? "").trim();

    try {
      if (mode === "forgot-password") {
        const result = await authClient.requestPasswordReset({
          email,
          redirectTo: `${window.location.origin}/reset-password`,
        });
        if (result.error) throw new Error(result.error.message);
        setMessage("If an account matches that email, a password reset link is on its way.");
        setComplete(true);
        return;
      }

      const password = String(form.get("password") ?? "");
      if (mode === "sign-up") {
        const result = await authClient.signUp.email({
          name: String(form.get("name") ?? "").trim(),
          email,
          password,
        });
        if (result.error) throw new Error(result.error.message);
        setMessage("Your account is ready. Wedding workspace setup is the next step.");
        setComplete(true);
      } else {
        const result = await authClient.signIn.email({ email, password });
        if (result.error) throw new Error(result.error.message);
        setMessage("You’re signed in. The wedding workspace dashboard is still being built.");
        setComplete(true);
      }
    } catch (caught) {
      setError(errorMessage(caught));
    } finally {
      setPending(false);
    }
  }

  return (
    <main className={styles.page}>
      <Link className={styles.brand} href="/">✳ <span>wedora</span></Link>
      <div className={styles.card}>
        <div className={styles.mark}>✳</div>
        <p className={styles.eyebrow}>{copy.eyebrow}</p>
        <h1>{copy.title}</h1>
        <p className={styles.intro}>{copy.intro}</p>
        {!complete && <form onSubmit={handleSubmit}>
          {mode === "sign-up" && <label>Your name<input name="name" autoComplete="name" placeholder="e.g. Aanya Sharma" required /></label>}
          <label>Email address<input name="email" type="email" autoComplete="email" placeholder="you@example.com" required /></label>
          {mode !== "forgot-password" && <label>Password<input name="password" type="password" autoComplete={mode === "sign-in" ? "current-password" : "new-password"} placeholder={mode === "sign-up" ? "At least 8 characters" : "Enter your password"} minLength={mode === "sign-up" ? 8 : undefined} required /></label>}
          {error && <p className={styles.message} role="alert">{error}</p>}
          <button className={styles.submit} type="submit" disabled={pending}>{pending ? "Please wait…" : copy.action} <span aria-hidden="true">→</span></button>
        </form>}
        {complete && <p className={styles.message} role="status">{message}</p>}
        {mode === "sign-in" && !complete && <Link className={styles.forgot} href="/forgot-password">Forgot password?</Link>}
        <div className={styles.switcher}>{mode === "sign-up" ? <>Already have an account? <Link href="/sign-in">Sign in</Link></> : mode === "sign-in" || mode === "forgot-password" ? <>Remembered it? <Link href="/sign-in">Back to sign in</Link></> : null}</div>
      </div>
      <p className={styles.demo}>Just looking around? <Link href="/demo">Explore the sample dashboard</Link></p>
      <p className={styles.privacy}>Your plans belong to you. We’ll never share your wedding details.</p>
    </main>
  );
}
