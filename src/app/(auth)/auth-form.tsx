"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { authClient } from "@/lib/auth-client";
import PasswordInput from "./password-input";
import { authErrorMessage } from "./auth-errors";
import styles from "./auth.module.css";

type Mode = "sign-up" | "sign-in" | "forgot-password";

const content = {
  "sign-up": { eyebrow: "YOUR WEDDING, YOUR WAY", title: "Create your account", intro: "Start a private space for your wedding plans.", action: "Create account", pending: "Creating your account…" },
  "sign-in": { eyebrow: "WELCOME BACK", title: "Sign in to Wedora", intro: "Pick up where you left off with your plans.", action: "Sign in", pending: "Signing you in…" },
  "forgot-password": { eyebrow: "ACCOUNT HELP", title: "Reset your password", intro: "Enter the email address on your Wedora account.", action: "Send reset link", pending: "Sending your reset link…" },
} as const;

function safeReturnTo(value: string | null) {
  if (!value || !value.startsWith("/") || value.startsWith("//")) return null;
  try {
    const destination = new URL(value, window.location.origin);
    return destination.origin === window.location.origin
      ? `${destination.pathname}${destination.search}${destination.hash}`
      : null;
  } catch {
    return null;
  }
}

export default function AuthForm({ mode }: { mode: Mode }) {
  const pathname = usePathname();
  return <AuthFormContent key={pathname} mode={mode} />;
}

function AuthFormContent({ mode }: { mode: Mode }) {
  const router = useRouter();
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const [complete, setComplete] = useState(false);
  const copy = content[mode];

  function preserveReturnTo(event: React.MouseEvent<HTMLAnchorElement>, destination: string) {
    const returnTo = safeReturnTo(new URLSearchParams(window.location.search).get("returnTo"));
    if (!returnTo || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    router.replace(`${destination}?returnTo=${encodeURIComponent(returnTo)}`);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;

    setMessage("");
    setError("");
    setPending(true);

    const form = new FormData(event.currentTarget);
    const email = String(form.get("email") ?? "").trim();
    const name = String(form.get("name") ?? "").trim();
    const password = String(form.get("password") ?? "");

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) {
      setError("Enter a valid email address (up to 254 characters).");
      setPending(false);
      return;
    }
    if (mode === "sign-up" && (name.length < 2 || name.length > 100)) {
      setError("Enter your name using 2 to 100 characters.");
      setPending(false);
      return;
    }
    if (mode !== "forgot-password" && (password.length < (mode === "sign-up" ? 8 : 1) || password.length > 128)) {
      setError(mode === "sign-up" ? "Choose a password between 8 and 128 characters." : "Enter your password.");
      setPending(false);
      return;
    }

    try {
      if (mode === "forgot-password") {
        const resetResponse = await fetch("/api/auth/password-reset/request", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email }),
        });
        const reset = await resetResponse.json().catch(() => null);
        if (!resetResponse.ok) throw new Error(reset?.error?.message || "We couldn’t send the reset email. Please try again shortly.");
        setMessage(reset?.message || "The reset email was accepted by Gmail. Check your inbox and spam folder.");
        setComplete(true);
        return;
      }

      if (mode === "sign-up") {
        const returnTo = safeReturnTo(new URLSearchParams(window.location.search).get("returnTo"));
        const result = await authClient.signUp.email({
          name,
          email,
          password,
          callbackURL: returnTo || "/weddings",
        });
        if (result.error) throw result.error;
        setMessage("Check your inbox for a verification link to finish creating your account. You can also sign in to request another link.");
        setComplete(true);
      } else {
        const returnTo = safeReturnTo(new URLSearchParams(window.location.search).get("returnTo"));
        const result = await authClient.signIn.email({ email, password, callbackURL: returnTo || "/weddings" });
        if (result.error) throw result.error;
        if (returnTo) {
          router.replace(returnTo);
          return;
        }
        router.replace("/weddings");
        return;
      }
    } catch (caught) {
      setError(authErrorMessage(caught, mode));
    } finally {
      setPending(false);
    }
  }

  return (
    <main className={styles.page}>
      <Link className={styles.brand} href="/">✳ <span>wedora</span></Link>
      <div className={styles.card}>
        <div className={styles.mark} aria-hidden="true">✳</div>
        <p className={styles.eyebrow}>{copy.eyebrow}</p>
        <h1>{copy.title}</h1>
        <p className={styles.intro}>{copy.intro}</p>
        {!complete && <form suppressHydrationWarning onSubmit={handleSubmit} aria-busy={pending}>
          {mode === "sign-up" && <label>Your name<input suppressHydrationWarning name="name" autoComplete="name" placeholder="e.g. Aanya Sharma" minLength={2} maxLength={100} required /></label>}
          <label>Email address<input suppressHydrationWarning name="email" type="email" autoComplete="email" placeholder="you@example.com" maxLength={254} required /></label>
          {mode !== "forgot-password" && <PasswordInput
            label="Password"
            name="password"
            autoComplete={mode === "sign-in" ? "current-password" : "new-password"}
            placeholder={mode === "sign-up" ? "At least 8 characters" : "Enter your password"}
            minLength={mode === "sign-up" ? 8 : undefined}
          />}
          {error && <p className={styles.message} role="alert" aria-live="polite">{error}</p>}
          <button suppressHydrationWarning className={styles.submit} type="submit" disabled={pending}>
            {pending ? <><span className={styles.spinner} aria-hidden="true" />{copy.pending}</> : <>{copy.action}<span aria-hidden="true">→</span></>}
          </button>
        </form>}
        {complete && <>
          <p className={styles.success} role="status" aria-live="polite">{message}</p>
          {mode === "sign-up" && <Link className={styles.continueLink} href="/sign-in" onClick={(event) => preserveReturnTo(event, "/sign-in")}><span>Back to sign in</span><span className={styles.continueArrow} aria-hidden="true">→</span></Link>}
        </>}
        {mode === "sign-in" && !complete && <Link className={styles.forgot} href="/forgot-password">Forgot password?</Link>}
        <div className={styles.switcher}>
          {mode === "sign-up" && <>Already have an account? <Link href="/sign-in" onClick={(event) => preserveReturnTo(event, "/sign-in")}>Sign in</Link></>}
          {mode === "sign-in" && <>New to Wedora? <Link href="/sign-up" onClick={(event) => preserveReturnTo(event, "/sign-up")}>Create an account</Link></>}
          {mode === "forgot-password" && <>Remembered your password? <Link href="/sign-in">Back to sign in</Link></>}
        </div>
      </div>
      <p className={styles.demo}>Just looking around? <Link href="/demo">Explore the sample dashboard</Link></p>
      <p className={styles.privacy}>Your plans belong to you. We’ll never share your wedding details.</p>
    </main>
  );
}
