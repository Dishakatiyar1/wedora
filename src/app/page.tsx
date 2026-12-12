import Link from "next/link";
import styles from "./page.module.css";

const features = [
  {
    number: "01",
    icon: "calendar",
    title: "Every ceremony, in view",
    description:
      "Keep dates, venues, guest lists, and the little details for each function together.",
  },
  {
    number: "02",
    icon: "people",
    title: "Your people, included",
    description:
      "Give your family a place to help, while keeping important wedding decisions with you.",
  },
  {
    number: "03",
    icon: "sparkle",
    title: "The details, under control",
    description:
      "Bring tasks, budgets, vendors, and invitations into one shared wedding workspace.",
  },
  {
    number: "04",
    icon: "photo",
    title: "A warm welcome for guests",
    description:
      "Share your wedding information, collect RSVPs, and make room for everyone’s photos.",
  },
] as const;

const steps = [
  {
    number: "01",
    title: "Make it yours",
    description: "Start with the wedding you’re planning: your dates, traditions, and people.",
  },
  {
    number: "02",
    title: "Bring everyone together",
    description: "Share the right details with your partner, family, and invited guests.",
  },
  {
    number: "03",
    title: "Enjoy what you planned",
    description: "Keep the moving pieces close, so you can be present for the moments that matter.",
  },
] as const;

function BrandMark() {
  return (
    <svg aria-hidden="true" viewBox="0 0 36 36" fill="none" className={styles.brandMark}>
      <path d="M18 3.5c2.25 7.2 7.3 12.25 14.5 14.5-7.2 2.25-12.25 7.3-14.5 14.5C15.75 25.3 10.7 20.25 3.5 18 10.7 15.75 15.75 10.7 18 3.5Z" />
      <circle cx="18" cy="18" r="3.1" />
    </svg>
  );
}

function ArrowIcon({ diagonal = false }: { diagonal?: boolean }) {
  return diagonal ? (
    <svg aria-hidden="true" viewBox="0 0 20 20" fill="none" className={styles.arrowIcon}>
      <path d="M5 15 15 5M6 5h9v9" />
    </svg>
  ) : (
    <svg aria-hidden="true" viewBox="0 0 20 20" fill="none" className={styles.arrowIcon}>
      <path d="M3.5 10h12m-5-5 5 5-5 5" />
    </svg>
  );
}

function FeatureIcon({ kind }: { kind: (typeof features)[number]["icon"] }) {
  if (kind === "calendar") {
    return (
      <svg aria-hidden="true" viewBox="0 0 28 28" fill="none">
        <rect x="4.5" y="6.5" width="19" height="17" rx="3" />
        <path d="M9 4v5m10-5v5M5 11.5h18M9 16h3m4 0h3M9 19.5h3" />
      </svg>
    );
  }
  if (kind === "people") {
    return (
      <svg aria-hidden="true" viewBox="0 0 28 28" fill="none">
        <circle cx="11" cy="9" r="3.5" />
        <path d="M4.5 22v-1.5a6.5 6.5 0 0 1 13 0V22h-13Zm13-16a3.5 3.5 0 0 1 0 6.8m2.3 3a5.5 5.5 0 0 1 3.7 5.2V22h-3" />
      </svg>
    );
  }
  if (kind === "photo") {
    return (
      <svg aria-hidden="true" viewBox="0 0 28 28" fill="none">
        <rect x="4.5" y="5.5" width="19" height="17" rx="3" />
        <circle cx="10" cy="11" r="1.8" />
        <path d="m6 20 5.3-5 3.6 3 3.1-2.7L22 19" />
      </svg>
    );
  }
  return (
    <svg aria-hidden="true" viewBox="0 0 28 28" fill="none">
      <path d="M14 3.5c1.65 5.2 5.3 8.85 10.5 10.5-5.2 1.65-8.85 5.3-10.5 10.5C12.35 19.3 8.7 15.65 3.5 14 8.7 12.35 12.35 8.7 14 3.5Z" />
      <path d="M22.5 3.5v5m-2.5-2.5h5M5.5 19v5m-2.5-2.5h5" />
    </svg>
  );
}

export default function HomePage() {
  return (
    <div className={styles.site}>
      <a className={styles.skipLink} href="#main-content">
        Skip to content
      </a>

      <div className={styles.announcement}>
        <span className={styles.announcementDot} />
        A calmer way to plan an Indian wedding <span className={styles.announcementDivider}>·</span> Explore the sample dashboard, no account needed
      </div>

      <header className={styles.header}>
        <div className={styles.headerInner}>
          <Link className={styles.brand} href="#top" aria-label="Wedora home">
            <BrandMark />
            <span>wedora</span>
          </Link>

          <nav className={styles.desktopNav} aria-label="Main navigation">
            <Link href="#why-wedora">Why Wedora</Link>
            <Link href="#how-it-works">How it works</Link>
            <Link href="/sign-in">Sign in</Link>
            <Link href="/sign-up">Create account</Link>
          </nav>

          <Link className={styles.headerCta} href="/demo">
            Explore the demo <ArrowIcon diagonal />
          </Link>

          <details className={styles.mobileMenu}>
            <summary aria-label="Open navigation menu">
              <span />
              <span />
            </summary>
            <nav aria-label="Mobile navigation">
              <Link href="#why-wedora">Why Wedora</Link>
              <Link href="#how-it-works">How it works</Link>
              <Link href="#for-everyone">For your people</Link>
              <Link href="/demo">Explore demo</Link>
              <Link href="/sign-in">Sign in</Link>
              <Link href="/sign-up">Create account</Link>
            </nav>
          </details>
        </div>
      </header>

      <main id="main-content">
        <section className={styles.hero} id="top" aria-labelledby="hero-heading">
          <div className={styles.heroInner}>
            <div className={styles.heroCopy}>
              <p className={styles.eyebrow}>
                <span className={styles.eyebrowRule} />
                Made for the days around your day
              </p>
              <h1 id="hero-heading">
                The wedding
                <br />
                you imagine.
                <br />
                <em>The plan to<br />match.</em>
              </h1>
              <p className={styles.heroDescription}>
                The celebrations are many. The people are precious. Keep every part of your wedding moving together, in one thoughtful place.
              </p>
              <div className={styles.heroActions}>
                <Link className={styles.primaryButton} href="/demo">
                  Explore the demo <ArrowIcon />
                </Link>
                <Link className={styles.textButton} href="/sign-up">
                  Start planning <span>→</span>
                </Link>
              </div>
              <div className={styles.heroNote}>
                <span className={styles.avatarStack} aria-hidden="true">
                  <span>Y</span>
                  <span>F</span>
                  <span>G</span>
                </span>
                <span>For the couple, the family, and everyone celebrating</span>
              </div>
            </div>

            <div className={styles.heroVisual} role="img" aria-label="Illustration of a wedding planning workspace">
              <div className={styles.visualHalo} />
              <div className={`${styles.visualLeaf} ${styles.visualLeafOne}`} aria-hidden="true">✳</div>
              <div className={`${styles.visualLeaf} ${styles.visualLeafTwo}`} aria-hidden="true">✳</div>

              <div className={styles.workspaceCard}>
                <div className={styles.workspaceTopbar}>
                  <span className={styles.workspaceBrand}><BrandMark /> wedora</span>
                  <span className={styles.sampleLabel}>SAMPLE SPACE</span>
                </div>
                <div className={styles.workspaceHeading}>
                  <span className={styles.workspaceKicker}>THE CELEBRATION OF</span>
                  <strong>Mira <i>&</i> Kabir</strong>
                  <span className={styles.workspaceDate}>Jaipur <b>·</b> 16 February 2027</span>
                </div>
                <div className={styles.countdownPanel}>
                  <div>
                    <span className={styles.countdownLabel}>Until your first celebration</span>
                    <div className={styles.countdownNumber}>112 <small>days</small></div>
                  </div>
                  <span className={styles.countdownFlower} aria-hidden="true">✳</span>
                </div>
                <div className={styles.workspaceStats}>
                  <div><span>GUESTS INVITED</span><strong>186</strong></div>
                  <div><span>PLANS IN MOTION</span><strong>24 <small>tasks</small></strong></div>
                  <div><span>CELEBRATIONS</span><strong>04 <small>days</small></strong></div>
                </div>
                <div className={styles.workspaceEvents}>
                  <div className={styles.eventsHeading}><span>UP NEXT</span><span>View all <ArrowIcon diagonal /></span></div>
                  <div className={styles.eventRow}>
                    <span className={`${styles.eventDate} ${styles.eventDateRose}`}><b>12</b> FEB</span>
                    <span><strong>Mehendi</strong><small>Courtyard · 4:00 PM</small></span>
                    <span className={styles.eventDots}>•••</span>
                  </div>
                  <div className={styles.eventRow}>
                    <span className={`${styles.eventDate} ${styles.eventDateSage}`}><b>14</b> FEB</span>
                    <span><strong>Sangeet night</strong><small>Terrace · 7:30 PM</small></span>
                    <span className={styles.eventDots}>•••</span>
                  </div>
                </div>
              </div>

              <div className={styles.floatingNote}>
                <span className={styles.floatingCheck} aria-hidden="true">✓</span>
                <span><strong>One less thing to hold</strong><small>Your people are in the loop</small></span>
              </div>
              <div className={styles.floatingPhoto} aria-hidden="true">
                <span className={styles.photoSun} />
                <span className={styles.photoHillOne} />
                <span className={styles.photoHillTwo} />
                <span className={styles.photoCaption}>A day worth remembering</span>
              </div>
            </div>
          </div>
          <div className={styles.heroBottom}>
            <span>Many traditions. One shared plan.</span>
            <a href="#why-wedora" aria-label="Scroll to learn why Wedora"><span /> Scroll to explore</a>
          </div>
        </section>

        <section className={styles.introSection} id="why-wedora" aria-labelledby="intro-heading">
          <div className={styles.sectionEyebrow}><span>01</span> THE WEDDING IS MORE THAN ONE DAY</div>
          <div className={styles.introGrid}>
            <h2 id="intro-heading">All the big feelings.<br /><em>Fewer loose ends.</em></h2>
            <div className={styles.introText}>
              <p>
                A wedding brings together rituals, relatives, friends, and a hundred details. Wedora is being designed to give all of it a little more room to breathe.
              </p>
              <p>
                From the first guest list to the last dance, your plans can live in one place that feels clear to you and welcoming to your people.
              </p>
            </div>
          </div>
          <div className={styles.featureGrid}>
            {features.map((feature) => (
              <article className={styles.featureCard} key={feature.number}>
                <div className={styles.featureCardTop}>
                  <span className={styles.featureIcon}><FeatureIcon kind={feature.icon} /></span>
                  <span className={styles.featureNumber}>{feature.number}</span>
                </div>
                <h3>{feature.title}</h3>
                <p>{feature.description}</p>
                <span className={styles.featureAccent} aria-hidden="true" />
              </article>
            ))}
          </div>
        </section>

        <section className={styles.peopleSection} id="for-everyone" aria-labelledby="people-heading">
          <div className={styles.peopleDecor} aria-hidden="true">✳</div>
          <div className={styles.peopleCopy}>
            <div className={styles.sectionEyebrow}><span>02</span> A PLACE FOR YOUR PEOPLE</div>
            <h2 id="people-heading">Planning is better<br />when it’s <em>shared.</em></h2>
            <p>
              Your partner sees the whole picture. Your family can help with the details. Your guests know where to be. Everyone gets the information they need, with less of the back-and-forth.
            </p>
            <Link className={styles.lightTextLink} href="#how-it-works">See how it comes together <ArrowIcon /></Link>
          </div>
          <div className={styles.peopleCards}>
            <article className={styles.peopleCard}>
              <span className={`${styles.peopleIcon} ${styles.peopleIconRose}`}>01</span>
              <span><strong>You two</strong><small>The decisions, dates, and big picture</small></span>
              <span className={styles.peopleCardCheck}>✓</span>
            </article>
            <article className={`${styles.peopleCard} ${styles.peopleCardOffset}`}>
              <span className={`${styles.peopleIcon} ${styles.peopleIconGold}`}>02</span>
              <span><strong>Your family</strong><small>The helping hands and shared details</small></span>
              <span className={styles.peopleCardCheck}>✓</span>
            </article>
            <article className={styles.peopleCard}>
              <span className={`${styles.peopleIcon} ${styles.peopleIconSage}`}>03</span>
              <span><strong>Your guests</strong><small>The schedule, RSVP, and little updates</small></span>
              <span className={styles.peopleCardCheck}>✓</span>
            </article>
            <div className={styles.peopleFootnote}><span>✳</span> A little more together, at every step.</div>
          </div>
        </section>

        <section className={styles.stepsSection} id="how-it-works" aria-labelledby="steps-heading">
          <div className={styles.stepsHeader}>
            <div>
              <div className={styles.sectionEyebrow}><span>03</span> A PLAN THAT FEELS LIKE YOURS</div>
              <h2 id="steps-heading">From “where do we start?”<br /><em>to “we’ve got this.”</em></h2>
            </div>
            <p>One welcoming space for the people and plans that make your celebration yours.</p>
          </div>
          <div className={styles.stepsGrid}>
            {steps.map((step, index) => (
              <article className={styles.stepCard} key={step.number}>
                <div className={styles.stepTop}><span>{step.number}</span><span className={styles.stepLine} /></div>
                <div className={`${styles.stepShape} ${index === 1 ? styles.stepShapeMiddle : ""}`} aria-hidden="true">
                  {index === 0 ? <span className={styles.stepShapeCalendar}>12<br /><small>FEB</small></span> : null}
                  {index === 1 ? <span className={styles.stepShapePeople}>Y <i>F</i> G</span> : null}
                  {index === 2 ? <span className={styles.stepShapeStar}>✳</span> : null}
                </div>
                <h3>{step.title}</h3>
                <p>{step.description}</p>
              </article>
            ))}
          </div>
        </section>

        <section className={styles.guestSection} aria-labelledby="guest-heading">
          <div className={styles.guestCard}>
            <div className={styles.guestIllustration} aria-hidden="true">
              <div className={styles.inviteCard}>
                <span className={styles.inviteFlourish}>✳</span>
                <span className={styles.inviteLabel}>WITH JOY IN OUR HEARTS</span>
                <strong>Mira <i>&</i> Kabir</strong>
                <span className={styles.inviteRule} />
                <span className={styles.inviteDate}>INVITE YOU TO CELEBRATE</span>
                <span className={styles.inviteDate}>12 — 16 FEBRUARY · JAIPUR</span>
              </div>
              <div className={styles.inviteStamp}>YOU’RE<br />INVITED</div>
            </div>
            <div className={styles.guestCopy}>
              <div className={styles.sectionEyebrow}><span>04</span> FOR THE PEOPLE YOU LOVE</div>
              <h2 id="guest-heading">Your guests have<br />a place <em>in the story.</em></h2>
              <p>
                A simple wedding link can bring the schedule, venue details, RSVP, and photo sharing within easy reach—without asking guests to download an app.
              </p>
              <Link className={styles.outlineButton} href="/demo">View the sample dashboard <ArrowIcon /></Link>
            </div>
          </div>
        </section>

        <section className={styles.faqSection} aria-labelledby="faq-heading">
          <div className={styles.faqIntro}>
            <div className={styles.sectionEyebrow}><span>05</span> A FEW GOOD QUESTIONS</div>
            <h2 id="faq-heading">Good to <em>know.</em></h2>
            <p>We’re building Wedora with real wedding days—and real families—in mind.</p>
          </div>
          <div className={styles.faqList}>
            <details>
              <summary>Is Wedora designed for Indian weddings?<span>+</span></summary>
              <p>Yes. Wedora is being shaped around multi-day celebrations, different traditions, and the many people who help make a wedding happen.</p>
            </details>
            <details>
              <summary>Do guests need to create an account?<span>+</span></summary>
              <p>The V1 plan is to let guests see wedding information and respond to invitations through a shared or personal link, without creating an account.</p>
            </details>
            <details>
              <summary>Can our family help with the planning?<span>+</span></summary>
              <p>That’s part of the plan. Couples will have a private workspace and be able to invite family members to help with day-to-day wedding details.</p>
            </details>
            <details>
              <summary>Can I start planning with Wedora today?<span>+</span></summary>
              <p>The public sample dashboard is open to explore, and you can create an account to get started. Wedding workspace setup is coming next.</p>
            </details>
          </div>
        </section>

        <section className={styles.finalCta} id="the-next-step" aria-labelledby="final-heading">
          <div className={styles.finalOrnament} aria-hidden="true">✳</div>
          <p className={styles.finalEyebrow}>YOUR DAY, YOUR PEOPLE, YOUR WAY</p>
          <h2 id="final-heading">Make room for<br /><em>the moments.</em></h2>
          <p className={styles.finalDescription}>We’re thoughtfully building a calmer way to bring every part of your wedding together.</p>
          <Link className={styles.finalButton} href="/sign-up">Create your wedding space <ArrowIcon diagonal /></Link>
          <span className={styles.finalNote}>Want a preview first? <Link href="/demo">Explore the sample dashboard</Link></span>
        </section>
      </main>

      <footer className={styles.footer}>
        <div className={styles.footerMain}>
          <Link className={styles.brand} href="#top" aria-label="Wedora home"><BrandMark /><span>wedora</span></Link>
          <p>Thoughtful planning for days you’ll remember.</p>
          <nav aria-label="Footer navigation">
            <Link href="#why-wedora">Why Wedora</Link>
            <Link href="#how-it-works">How it works</Link>
            <Link href="#for-everyone">For your people</Link>
            <Link href="/demo">Demo</Link>
            <Link href="/sign-in">Sign in</Link>
          </nav>
        </div>
        <div className={styles.footerBottom}><span>© 2026 Wedora</span><span>Made with care, for all the days around your day.</span></div>
      </footer>
    </div>
  );
}
