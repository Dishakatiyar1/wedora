"use client";

import { useState } from "react";
import Link from "next/link";
import styles from "./auth.module.css";

type Mode = "sign-up" | "sign-in" | "forgot-password";

const content = {
  "sign-up": { eyebrow: "YOUR WEDDING, YOUR WAY", title: "Create your account", intro: "Start a private space for your wedding plans.", action: "Create account" },
  "sign-in": { eyebrow: "WELCOME BACK", title: "Sign in to Wedora", intro: "Pick up where you left off with your plans.", action: "Sign in" },
  "forgot-password": { eyebrow: "ACCOUNT HELP", title: "Reset your password", intro: "Enter the email for your account. We’ll send a reset link when email is set up.", action: "Send reset link" },
} as const;

export default function AuthForm({ mode }: { mode: Mode }) {
  const [message, setMessage] = useState("");
  const copy = content[mode];
  return (
    <main className={styles.page}>
      <Link className={styles.brand} href="/">✳ <span>wedora</span></Link>
      <div className={styles.card}>
        <div className={styles.mark}>✳</div>
        <p className={styles.eyebrow}>{copy.eyebrow}</p>
        <h1>{copy.title}</h1>
        <p className={styles.intro}>{copy.intro}</p>
        <div className={styles.setup} role="status"><b>Account setup is in progress</b><span>Authentication and email delivery are not connected yet. You can explore the sample dashboard while we finish setup.</span></div>
        <form onSubmit={(event) => { event.preventDefault(); setMessage("Account access isn’t available yet. Your details were not sent or saved."); }}>
          {mode === "sign-up" && <label>Your name<input name="name" autoComplete="name" placeholder="e.g. Aanya Sharma" required /></label>}
          <label>Email address<input name="email" type="email" autoComplete="email" placeholder="you@example.com" required /></label>
          {mode !== "forgot-password" && <label>Password<input name="password" type="password" autoComplete={mode === "sign-in" ? "current-password" : "new-password"} placeholder={mode === "sign-up" ? "At least 8 characters" : "Enter your password"} minLength={mode === "sign-up" ? 8 : undefined} required /></label>}
          {message && <p className={styles.message} role="alert">{message}</p>}
          <button className={styles.submit} type="submit">{copy.action} <span aria-hidden="true">→</span></button>
        </form>
        {mode === "sign-in" && <Link className={styles.forgot} href="/forgot-password">Forgot password?</Link>}
        <div className={styles.switcher}>{mode === "sign-up" ? <>Already have an account? <Link href="/sign-in">Sign in</Link></> : mode === "sign-in" ? <>New to Wedora? <Link href="/sign-up">Create an account</Link></> : <>Remembered it? <Link href="/sign-in">Back to sign in</Link></>}</div>
      </div>
      <p className={styles.demo}>Just looking around? <Link href="/demo">Explore the sample dashboard</Link></p>
      <p className={styles.privacy}>Your plans belong to you. We’ll never share your wedding details.</p>
    </main>
  );
}
