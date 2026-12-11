import Link from "next/link";
import styles from "./demo.module.css";

const events = [
  { date: "12 FEB", name: "Mehendi", detail: "Courtyard · 4:00 PM", tone: "rose" },
  { date: "14 FEB", name: "Sangeet night", detail: "Terrace · 7:30 PM", tone: "gold" },
  { date: "16 FEB", name: "Wedding ceremony", detail: "Garden pavilion · 10:00 AM", tone: "sage" },
];

export default function DemoPage() {
  return (
    <main className={styles.page}>
      <header className={styles.topbar}>
        <Link className={styles.brand} href="/">✳ <span>wedora</span></Link>
        <div className={styles.topActions}><span className={styles.demoPill}>DEMO · SAMPLE DATA</span><Link className={styles.signIn} href="/sign-in">Sign in</Link><Link className={styles.create} href="/sign-up">Create account</Link></div>
      </header>
      <div className={styles.notice}><span aria-hidden="true">ⓘ</span> You’re exploring a sample wedding. Changes are not saved, and this data belongs to no real couple.</div>
      <div className={styles.layout}>
        <aside className={styles.sidebar} aria-label="Demo sections">
          <Link className={styles.active} href="#overview">Overview</Link><Link href="#events">Events</Link><Link href="#guests">Guests</Link><Link href="#planning">Planning</Link>
          <div className={styles.sideBottom}><span className={styles.avatar}>MK</span><span><b>Mira & Kabir</b><small>Sample workspace</small></span></div>
        </aside>
        <section id="overview" className={styles.content}>
          <div className={styles.welcome}><div><span className={styles.eyebrow}>SAMPLE WEDDING · JAIPUR</span><h1>Mira <i>&</i> Kabir</h1><p>16 February 2027 <span>·</span> Jaipur, Rajasthan</p></div><span className={styles.days}>112 <small>days to go</small></span></div>
          <div className={styles.stats}>
            <article><span>GUESTS INVITED</span><b>186</b><small>Across both families</small></article><article><span>CONFIRMED</span><b>124</b><small>67% of invited guests</small></article><article><span>UPCOMING EVENTS</span><b>3</b><small>Next: Mehendi</small></article><article><span>PLANS COMPLETED</span><b>18 <small>/ 24</small></b><small>6 still to do</small></article>
          </div>
          <div className={styles.columns}>
            <section className={styles.card} id="events"><div className={styles.cardHead}><div><span className={styles.eyebrow}>COMING TOGETHER</span><h2>Wedding events</h2></div><span className={styles.counter}>3 events</span></div>{events.map((event)=><article className={styles.event} key={event.name}><span className={`${styles.eventDate} ${styles[event.tone]}`}>{event.date}</span><span className={styles.eventText}><b>{event.name}</b><small>{event.detail}</small></span><span className={styles.arrow} aria-hidden="true">↗</span></article>)}</section>
            <section className={styles.card} id="planning"><div className={styles.cardHead}><div><span className={styles.eyebrow}>A LITTLE AT A TIME</span><h2>Planning progress</h2></div><span className={styles.progressValue}>75%</span></div><div className={styles.progressTrack}><span /></div><p className={styles.muted}>18 of 24 tasks are complete</p><div className={styles.task}><span className={styles.checked}>✓</span><span><b>Confirm ceremony venue</b><small>Completed</small></span></div><div className={styles.task}><span className={styles.checked}>✓</span><span><b>Send invitations</b><small>Completed</small></span></div><div className={styles.task}><span className={styles.todo} /><span><b>Finalize menu tasting</b><small>Due 20 November</small></span></div></section>
          </div>
          <section className={styles.guestPanel} id="guests"><span className={styles.guestIcon}>♡</span><div><span className={styles.eyebrow}>EVERYONE IN THE LOOP</span><h2>186 guests, one shared list</h2><p>Keep track of invitations and replies from both sides of the family.</p></div><div className={styles.guestNumbers}><b>124 <small>confirmed</small></b><b>38 <small>awaiting reply</small></b><b>24 <small>not yet sent</small></b></div></section>
          <div className={styles.demoFooter}><span>Sample dashboard for demonstration · No sign-in needed</span><Link href="/sign-up">Want to plan your own wedding? Create an account →</Link></div>
        </section>
      </div>
    </main>
  );
}
