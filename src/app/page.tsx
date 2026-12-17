import Link from "next/link";
import Image from "next/image";
import DismissibleDetails from "@/components/shared/dismissible-details";
import ScrollToTop from "./scroll-to-top";
import styles from "./page.module.css";

const features = [
  {
    number: "01",
    icon: "calendar",
    title: "Create your wedding space",
    description:
      "Add your wedding names, date, and location to start a private workspace.",
  },
  {
    number: "02",
    icon: "people",
    title: "Invite your co-admin",
    description:
      "Invite your partner to join the workspace as an Admin and plan together.",
  },
  {
    number: "03",
    icon: "sparkle",
    title: "A private place to begin",
    description:
      "Your workspace is shared with the people you invite. You can update its details later.",
  },
  {
    number: "04",
    icon: "photo",
    title: "More planning tools are coming",
    description:
      "Organize your private guest list today. Event planning, invitation delivery, and RSVP updates are coming next.",
  },
] as const;

const steps = [
  {
    number: "01",
    title: "Create your account",
    description: "Sign up with your email and password to open your private planning space.",
  },
  {
    number: "02",
    title: "Set up your wedding",
    description: "Add both partner names, the wedding date, and an optional city and venue.",
  },
  {
    number: "03",
    title: "Invite your partner",
    description: "Send an Admin invitation so your partner can join the same workspace.",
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
        A shared starting point for your wedding plans
      </div>

      <header className={styles.header}>
        <div className={styles.headerInner}>
          <Link className={styles.brand} href="#top" aria-label="Wedora home">
            <BrandMark />
            <span>wedora</span>
          </Link>

          <nav className={styles.desktopNav} aria-label="Main navigation">
            <Link href="#why-wedora">What you can do</Link>
            <Link href="#how-it-works">How it works</Link>
            <Link href="/demo">Product preview</Link>
            <Link href="/sign-in">Sign in</Link>
          </nav>

          <Link className={styles.headerCta} href="/sign-up">
            Create your wedding space <ArrowIcon diagonal />
          </Link>

          <DismissibleDetails className={styles.mobileMenu} label="Open navigation menu" trigger={<><span /><span /></>}>
            <nav aria-label="Mobile navigation">
              <Link href="#why-wedora">What you can do</Link>
              <Link href="#how-it-works">How it works</Link>
              <Link href="#for-everyone">Coming next</Link>
              <Link href="/demo">Product preview</Link>
              <Link href="/sign-in">Sign in</Link>
              <Link href="/sign-up">Create account</Link>
            </nav>
          </DismissibleDetails>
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
                Create a private wedding workspace, add your wedding details, and invite your partner to plan alongside you.
              </p>
              <div className={styles.heroActions}>
                <Link className={styles.primaryButton} href="/sign-up">
                  Create your wedding space <ArrowIcon />
                </Link>
                <Link className={styles.textButton} href="/demo">
                  See the product preview <span>→</span>
                </Link>
              </div>
              <div className={styles.heroNote}>
                <span className={styles.avatarStack} aria-hidden="true">
                  <span>Y</span>
                  <span>F</span>
                  <span>G</span>
                </span>
                <span>Start with you and your partner</span>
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
                    <div className={styles.countdownNumber}>Sample <small>illustrative only</small></div>
                  </div>
                  <span className={styles.countdownFlower} aria-hidden="true">✳</span>
                </div>
                <div className={styles.workspaceStats}>
                  <div><span>SAMPLE GUESTS</span><strong>186</strong></div>
                  <div><span>SAMPLE TASKS</span><strong>24</strong></div>
                  <div><span>SAMPLE EVENTS</span><strong>04</strong></div>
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
                <Image
                  src="https://images.unsplash.com/photo-1519741497674-611481863552?auto=format&fit=crop&w=640&q=85"
                  alt=""
                  width={640}
                  height={960}
                  loading="eager"
                  unoptimized
                />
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
            <h2 id="intro-heading">A shared place to start.<br /><em>More tools to come.</em></h2>
            <div className={styles.introText}>
              <p>
                Wedding planning brings together two people, families, and many important details. Wedora gives you a private workspace to get started together.
              </p>
              <p>
                Today, you can create your wedding workspace, invite your partner, and manage a private guest list. Event planning, invitation delivery, budgets, and guest RSVP updates are being built.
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
            <h2 id="people-heading">Make the first step<br /><em>together.</em></h2>
            <p>
              Start with you and your partner, then invite family as Managers. Keep your guest list in the private workspace; guest links and RSVP responses are coming next.
            </p>
          <Link className={styles.lightTextLink} href="/sign-up">Start your wedding space <ArrowIcon /></Link>
          </div>
          <div className={styles.peopleCards}>
            <article className={styles.peopleCard}>
              <span className={`${styles.peopleIcon} ${styles.peopleIconRose}`}>01</span>
              <span><strong>You and your partner</strong><small>Two Admins, one shared workspace</small></span>
              <span className={`${styles.peopleCardStatus} ${styles.peopleStatusReady}`}>Ready</span>
            </article>
            <article className={`${styles.peopleCard} ${styles.peopleCardOffset}`}>
              <span className={`${styles.peopleIcon} ${styles.peopleIconGold}`}>02</span>
              <span><strong>Family Managers</strong><small>Invite relatives to help with planning</small></span>
              <span className={`${styles.peopleCardStatus} ${styles.peopleStatusReady}`}>Available</span>
            </article>
            <article className={styles.peopleCard}>
              <span className={`${styles.peopleIcon} ${styles.peopleIconSage}`}>03</span>
              <span><strong>Wedding guests</strong><small>Private guest list is ready; guest access is next</small></span>
              <span className={`${styles.peopleCardStatus} ${styles.peopleStatusReady}`}>Guest list ready</span>
            </article>
          </div>
        </section>

        <section className={styles.stepsSection} id="how-it-works" aria-labelledby="steps-heading">
          <div className={styles.stepsHeader}>
            <div>
              <div className={styles.sectionEyebrow}><span>03</span> A PLAN THAT FEELS LIKE YOURS</div>
              <h2 id="steps-heading">From “where do we start?”<br /><em>to “we’ve got this.”</em></h2>
            </div>
            <p>Your first step is ready: create an account, set up your wedding, and invite your partner.</p>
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
                Private guest lists are ready inside your wedding workspace. Public wedding pages, guest RSVP links, and photo sharing are planned for future releases. The preview shows an illustrative direction, not live features.
              </p>
              <Link className={styles.outlineButton} href="/demo">View the product preview <ArrowIcon /></Link>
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
              <p>Wedora is being designed for Indian weddings, including multi-day celebrations and different traditions. The current version focuses on creating a wedding workspace and inviting your partner.</p>
            </details>
            <details>
              <summary>Do guests need to create an account?<span>+</span></summary>
              <p>You can manage your guest list in your private wedding workspace. Guest links and RSVP responses are not available yet; we plan to let guests respond without creating an account.</p>
            </details>
            <details>
              <summary>Can our family help with the planning?<span>+</span></summary>
              <p>Yes. Invite family members as Managers to help with guest list and wedding planning. Your partner can join as an Admin.</p>
            </details>
            <details>
              <summary>Can I start planning with Wedora today?<span>+</span></summary>
              <p>Yes. Create an account, set up your wedding workspace, invite your partner, and start organizing your guest list. Events, invitation delivery, and RSVP updates are coming next.</p>
            </details>
          </div>
        </section>

        <section className={styles.finalCta} id="the-next-step" aria-labelledby="final-heading">
          <div className={styles.finalOrnament} aria-hidden="true">✳</div>
          <p className={styles.finalEyebrow}>YOUR DAY, YOUR PEOPLE, YOUR WAY</p>
          <h2 id="final-heading">Make room for<br /><em>the moments.</em></h2>
          <p className={styles.finalDescription}>We’re thoughtfully building a calmer way to bring every part of your wedding together.</p>
          <Link className={styles.finalButton} href="/sign-up">Create your wedding space <ArrowIcon diagonal /></Link>
          <span className={styles.finalNote}>Want a preview first? <Link href="/demo">View the product preview</Link></span>
        </section>
      </main>

      <footer className={styles.footer}>
        <div className={styles.footerMain}>
          <Link className={styles.brand} href="#top" aria-label="Wedora home"><BrandMark /><span>wedora</span></Link>
          <p>Thoughtful planning for days you’ll remember.</p>
          <nav aria-label="Footer navigation">
            <Link href="#why-wedora">What you can do</Link>
            <Link href="#how-it-works">How it works</Link>
            <Link href="#for-everyone">Coming next</Link>
            <Link href="/demo">Product preview</Link>
            <Link href="/sign-in">Sign in</Link>
            <Link href="/privacy">Privacy</Link>
            <Link href="/terms">Terms</Link>
            <Link href="/contact">Contact</Link>
          </nav>
        </div>
        <div className={styles.footerBottom}><span>© 2026 Wedora</span><span>Made with care, for all the days around your day.</span></div>
      </footer>

      <ScrollToTop />
    </div>
  );
}
