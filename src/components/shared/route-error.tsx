"use client";

import { useEffect } from "react";
import Link from "next/link";
import styles from "./route-status.module.css";

export default function RouteError({ title, description, error, retry }: { title: string; description: string; error: Error & { digest?: string }; retry: () => void }) {
  useEffect(() => {
    console.error("Route failed to load:", error);
  }, [error]);

  return <main className={styles.page}>
    <header className={styles.header}><Link className={styles.brand} href="/" aria-label="Wedora home">✳ <span>wedora</span></Link></header>
    <section className={styles.errorCard} role="alert">
      <div className={styles.errorMark} aria-hidden="true">!</div>
      <p className={styles.eyebrow}>LET’S TRY THAT AGAIN</p>
      <h1>{title}</h1>
      <p className={styles.description}>{description}</p>
      {error.digest && <p className={styles.reference}>Reference: {error.digest}</p>}
      <div className={styles.actions}><button className={styles.retry} type="button" onClick={retry}>Try again</button><Link className={styles.home} href="/">Return to Wedora</Link></div>
    </section>
  </main>;
}
