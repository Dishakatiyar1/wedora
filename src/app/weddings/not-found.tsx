import Link from "next/link";
import styles from "@/components/shared/route-status.module.css";

export default function WeddingNotFound() {
  return <main className={styles.page}>
    <header className={styles.header}><Link className={styles.brand} href="/" aria-label="Wedora home">✳ <span>wedora</span></Link></header>
    <section className={styles.errorCard}>
      <div className={styles.errorMark} aria-hidden="true">?</div>
      <p className={styles.eyebrow}>WEDDING SPACE</p>
      <h1>We couldn’t find this wedding</h1>
      <p className={styles.description}>It may have been removed, or this account may not have access to it.</p>
      <div className={styles.actions}><Link className={styles.retry} href="/weddings">View my weddings</Link><Link className={styles.home} href="/">Return to Wedora</Link></div>
    </section>
  </main>;
}
