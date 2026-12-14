import type { ReactNode } from "react";
import Link from "next/link";
import styles from "./public-page.module.css";

export function PublicPage({
  eyebrow,
  title,
  description,
  children,
  updated,
}: {
  eyebrow: string;
  title: string;
  description: string;
  children: ReactNode;
  updated?: string;
}) {
  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <div className={styles.headerInner}>
          <Link className={styles.brand} href="/" aria-label="Wedora home"><span aria-hidden="true">✳ </span>wedora</Link>
          <nav className={styles.nav} aria-label="Main navigation">
            <Link href="/">Home</Link>
            <Link href="/sign-in">Sign in</Link>
            <Link href="/sign-up">Create account</Link>
          </nav>
        </div>
      </header>
      <main className={styles.main}>
        <p className={styles.eyebrow}>{eyebrow}</p>
        <h1 className={styles.title}>{title}</h1>
        <p className={styles.description}>{description}</p>
        {updated ? <p className={styles.updated}>Last updated: {updated}</p> : null}
        <div className={styles.body}>{children}</div>
      </main>
      <footer className={styles.footer}>
        <div className={styles.footerInner}>
          <span>© 2026 Wedora</span>
          <nav className={styles.footerLinks} aria-label="Legal and contact">
            <Link href="/privacy">Privacy</Link>
            <Link href="/terms">Terms</Link>
            <Link href="/contact">Contact</Link>
          </nav>
        </div>
      </footer>
    </div>
  );
}

export function ContactMethod() {
  const email = process.env.NEXT_PUBLIC_CONTACT_EMAIL?.trim() || "secretarial1942483@gmail.com";
  if (!email) {
    return <p>Our public support email is being set up. Please check back soon.</p>;
  }
  return <a className={styles.contactEmail} href={`mailto:${email}`}>{email}</a>;
}
