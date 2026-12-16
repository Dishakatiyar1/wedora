import styles from "./workspace.module.css";

export default function LoadingWorkspacePage() {
  return <div className={styles.bodyLoading} role="status" aria-label="Loading workspace page">
    <div className={styles.loadingHeading} aria-hidden="true">
      <span className={styles.loadingEyebrow} />
      <span className={styles.loadingTitle} />
      <span className={styles.loadingSubtitle} />
    </div>
    <div className={styles.loadingPanel} aria-hidden="true">
      <div className={styles.loadingToolbar}><span /><span /></div>
      {[0, 1, 2].map((row) => <div className={styles.loadingRow} key={row}>
        <span className={styles.loadingAvatar} />
        <div><span className={styles.loadingName} /><span className={styles.loadingDetail} /></div>
      </div>)}
    </div>
    <span className={styles.loadingText}>Loading your workspace…</span>
  </div>;
}
