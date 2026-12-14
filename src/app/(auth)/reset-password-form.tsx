"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { authClient } from "@/lib/auth-client";
import PasswordInput from "./password-input";
import { authErrorMessage } from "./auth-errors";
import styles from "./auth.module.css";

export default function ResetPasswordForm({ token }: { token: string }) {
  const [error, setError] = useState("");
  const [complete, setComplete] = useState(false);
  const [pending, setPending] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    if (pending) return;
    setPending(true);
    const form = new FormData(event.currentTarget);
    const password = String(form.get("password") ?? "");
    const confirmation = String(form.get("confirmPassword") ?? "");

    if (password.length < 8 || password.length > 128) {
      setError("Choose a password between 8 and 128 characters.");
      setPending(false);
      return;
    }
    if (password !== confirmation) {
      setError("Those passwords do not match. Re-enter both password fields.");
      setPending(false);
      return;
    }

    try {
      const result = await authClient.resetPassword({ newPassword: password, token });
      if (result.error) throw new Error(result.error.message);
      setComplete(true);
    } catch (caught) {
      setError(authErrorMessage(caught, "reset-password"));
    } finally {
      setPending(false);
    }
  }

  return (
    <main className={styles.page}>
      <Link className={styles.brand} href="/">✳ <span>wedora</span></Link>
      <div className={styles.card}>
        <div className={styles.mark}>✳</div>
        <p className={styles.eyebrow}>ACCOUNT HELP</p>
        <h1>Choose a new password</h1>
        <p className={styles.intro}>Use at least 8 characters for your new password.</p>
        {complete ? <>
          <p className={styles.success} role="status">Your password has been updated.</p>
          <Link className={styles.submitLink} href="/sign-in">Back to sign in <span aria-hidden="true">→</span></Link>
        </> : !token ? <>
          <p className={styles.message} role="alert">This reset link is missing its token. Request a fresh link to continue.</p>
          <Link className={styles.submitLink} href="/forgot-password">Request a new link <span aria-hidden="true">→</span></Link>
        </> : <form suppressHydrationWarning onSubmit={handleSubmit} aria-busy={pending}>
          <PasswordInput label="New password" name="password" autoComplete="new-password" placeholder="8 to 128 characters" minLength={8} />
          <PasswordInput label="Confirm new password" name="confirmPassword" autoComplete="new-password" placeholder="Enter the password again" minLength={8} />
          {error && <p className={styles.message} role="alert" aria-live="polite">{error}</p>}
          <button suppressHydrationWarning className={styles.submit} type="submit" disabled={pending}>
            {pending ? <><span className={styles.spinner} aria-hidden="true" />Please wait…</> : <>Update password <span aria-hidden="true">→</span></>}
          </button>
        </form>}
      </div>
      <p className={styles.privacy}>Your plans belong to you. We’ll never share your wedding details.</p>
    </main>
  );
}
