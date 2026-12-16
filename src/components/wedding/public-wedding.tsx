import type { PublicWeddingContent } from "@/lib/wedding-website";
import WeddingCountdown from "./wedding-countdown";
import LivestreamPlayer from "./livestream-player";
import styles from "./public-wedding.module.css";

function dateLabel(value: string) {
  return new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(`${value}T00:00:00Z`));
}

function MapLink({ venue }: { venue: string }) {
  return <a className={styles.mapLink} href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(venue)}`} target="_blank" rel="noreferrer" aria-label={`Find ${venue} on Google Maps (opens in a new tab)`}>View map ↗</a>;
}

function FloralLine() {
  return <svg viewBox="0 0 180 200" fill="none" aria-hidden="true" className={styles.floral}>
    <path d="M22 190C55 151 68 109 98 68c16-22 34-40 62-58M48 157c-2-29-13-50-31-68 27 5 42 21 48 44M62 131c2-32-2-53-14-75 24 14 36 36 34 59M83 103c11-26 13-48 9-70 20 20 25 41 17 60M106 75c18-22 31-39 36-59 9 24 1 45-20 59M57 151c26-12 50-13 74-7-21 12-42 17-66 13M76 120c27-14 54-19 81-16-20 16-44 23-73 22M99 88c23-13 46-20 70-21-16 16-38 26-63 28" />
    <path d="M18 89c20 12 32 29 43 53M48 56c15 20 23 36 29 56M92 33c9 23 12 39 12 57M142 16c-3 20-12 39-28 57M131 144c-23 0-43 4-64 11M157 104c-25 4-47 10-68 19M169 67c-23 6-42 15-60 25" />
  </svg>;
}

export default function PublicWedding({ content, galleryHref }: { content: PublicWeddingContent; galleryHref?: string }) {
  const hasSections = content.events.length > 0 || content.announcements.length > 0 || !!content.youtubeId || !!content.contactText || !!galleryHref;
  return <main className={styles.site}>
    <header className={styles.header}><a className={styles.brand} href="#home" aria-label="Wedding website home"><span aria-hidden="true">✳</span> wedora</a>
      {hasSections && <nav aria-label="Wedding website sections" className={styles.nav}>
        {content.events.length > 0 && <a href="#schedule">Schedule</a>}
        {content.announcements.length > 0 && <a href="#updates">Updates</a>}
        {content.youtubeId && <a href="#livestream">Livestream</a>}
        {content.contactText && <a href="#contact">Contact</a>}
        {galleryHref && <a href={galleryHref}>Gallery</a>}
      </nav>}
    </header>
    <section className={styles.hero} id="home" aria-labelledby="couple-title">
      <FloralLine /><div className={styles.heroContent}>
        <p className={styles.eyebrow}>THE WEDDING CELEBRATION</p>
        <h1 id="couple-title">{content.couple}</h1>
        {content.weddingDate && <p className={styles.date}>{dateLabel(content.weddingDate)}</p>}
        {content.venue && <p className={styles.venue}>{content.venue} · <MapLink venue={content.venue} /></p>}
        {content.introduction && <p className={styles.introduction}>{content.introduction}</p>}
        {content.weddingDate && <WeddingCountdown date={content.weddingDate} timeZone={content.timeZone} />}
        {content.events.length > 0 && <a className={styles.scheduleLink} href="#schedule">View the schedule <span aria-hidden="true">↓</span></a>}
      </div><FloralLine />
    </section>
    <div className={styles.sections}>
      {content.events.length > 0 && <section className={styles.section} id="schedule"><p className={styles.eyebrow}>THE CELEBRATIONS</p><h2>Wedding schedule</h2>
        <div className={styles.eventList}>{content.events.map((event) => <article className={styles.event} key={event.id}>
          <div className={styles.eventDate}>{new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", timeZone: content.timeZone }).format(new Date(event.startsAt))}</div>
          <div><h3>{event.name}</h3><p>{new Intl.DateTimeFormat("en-IN", { hour: "numeric", minute: "2-digit", timeZone: content.timeZone }).format(new Date(event.startsAt))}{event.endsAt ? ` – ${new Intl.DateTimeFormat("en-IN", { hour: "numeric", minute: "2-digit", timeZone: content.timeZone }).format(new Date(event.endsAt))}` : ""}{event.venue ? ` · ${event.venue}` : ""}</p>{event.venue && <MapLink venue={event.venue} />}{event.description && <p>{event.description}</p>}</div>
        </article>)}</div>
      </section>}
      {content.announcements.length > 0 && <section className={styles.section} id="updates"><p className={styles.eyebrow}>FROM THE COUPLE</p><h2>Announcements</h2><div className={styles.updateList}>{content.announcements.map((item) => <article className={styles.update} key={item.id}><h3>{item.title}</h3><p>{item.body}</p></article>)}</div></section>}
      {content.youtubeId && <section className={styles.section} id="livestream"><p className={styles.eyebrow}>JOIN FROM ANYWHERE</p><h2>Livestream</h2><LivestreamPlayer videoId={content.youtubeId} /></section>}
      {content.contactText && <section className={styles.section} id="contact"><p className={styles.eyebrow}>GET IN TOUCH</p><h2>Contact</h2><p className={styles.contact}>{content.contactText}</p></section>}
    </div>
    <footer className={styles.footer}><span>✳ &nbsp; wedora</span><p>For RSVP, please use the personal link in your invitation.</p></footer>
  </main>;
}
