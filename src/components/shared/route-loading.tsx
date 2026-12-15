import Link from "next/link";
import styles from "./route-status.module.css";

export default function RouteLoading({ title, description }: { title: string; description: string }) {
  return <main className={styles.page} aria-busy="true">
    <header className={styles.header}><Link className={styles.brand} href="/" aria-label="Wedora home">✳ <span>wedora</span></Link></header>
    <section className={styles.loadingCard} role="status" aria-live="polite" aria-atomic="true">
      <div className={styles.loadingMark} aria-hidden="true"><span>✳</span></div>
      <p className={styles.eyebrow}>ONE MOMENT</p>
      <h1>{title}</h1>
      <p className={styles.description}>{description}</p>
      <div className={styles.progressTrack} aria-hidden="true"><span /></div>
      <span className={styles.srOnly}>Please wait while Wedora finishes loading this page.</span>
    </section>
    <div className={styles.skeleton} aria-hidden="true">
      <div><span /><span /><span /></div>
      <div><span /><span /><span /></div>
    </div>
  </main>;
}
