import type { Metadata } from "next";
import { ContactMethod, PublicPage } from "../public-page";
import styles from "../public-page.module.css";

export const metadata: Metadata = {
  title: "Privacy | Wedora",
  description: "How Wedora handles account, wedding workspace, and invitation information.",
};

export default function PrivacyPage() {
  return (
    <PublicPage eyebrow="Your information" title="Privacy" description="This notice describes the information handled by the current Wedora account and wedding setup features." updated="14 December 2026">
      <section>
        <h2>Information Wedora handles</h2>
        <ul>
          <li>Account details such as your name and email address, and authentication records needed to sign in and keep your account secure.</li>
          <li>Wedding workspace details you provide, such as partner names, wedding date, city, venue, and time zone.</li>
          <li>The email address and invitation status for a person you invite to join your wedding workspace.</li>
          <li>Limited technical session information, such as IP address and browser details, when provided to the authentication service.</li>
        </ul>
        <p>Wedora does not need or store your plain-text account password. Authentication credentials are handled by the authentication system.</p>
      </section>
      <section>
        <h2>How we use it</h2>
        <p>We use this information to create and secure accounts, provide wedding workspaces, send password reset and workspace invitation emails, and maintain the service.</p>
      </section>
      <section>
        <h2>Service providers</h2>
        <p>Wedora uses database and email infrastructure providers to operate the current features. These providers process information as needed to store workspace and account records or deliver transactional emails. We do not sell personal information.</p>
      </section>
      <section>
        <h2>Cookies and security</h2>
        <p>Authentication uses a session cookie to keep you signed in. We use access controls and standard application security practices, but no online service can promise absolute security.</p>
      </section>
      <section>
        <h2>Retention and requests</h2>
        <p>Account and workspace records are kept while needed to operate the service. Self-service account deletion and automated retention controls are not yet available. Contact us to request access, correction, or deletion of your information.</p>
        <ContactMethod />
      </section>
      <section>
        <h2>Changes and contact</h2>
        <p>We may update this notice as Wedora adds features. The current version and update date will be posted here.</p>
        <ContactMethod />
      </section>
      <aside className={styles.note}>Guest names, optional contact details, group, wedding side, party size, notes, and RSVP status are stored in your private wedding workspace and available to its authorized members. Guest-facing RSVP links, public wedding pages, photo sharing, and vendor features are not available yet.</aside>
    </PublicPage>
  );
}
