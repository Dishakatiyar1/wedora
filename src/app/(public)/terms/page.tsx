import type { Metadata } from "next";
import { ContactMethod, PublicPage } from "../public-page";
import styles from "../public-page.module.css";

export const metadata: Metadata = {
  title: "Terms | Wedora",
  description: "Terms for using Wedora accounts, wedding workspaces, and product previews.",
};

export default function TermsPage() {
  return (
    <PublicPage eyebrow="Using Wedora" title="Terms of use" description="These terms cover the current Wedora account, wedding workspace, invitation, and preview features." updated="14 December 2026">
      <section>
        <h2>Using the service</h2>
        <p>Wedora currently lets people create accounts, set up a wedding workspace, and invite a partner as an Admin. Additional planning features are still in development. The product preview uses fictional data and is not a working wedding workspace.</p>
      </section>
      <section>
        <h2>Your account and workspace</h2>
        <p>Provide accurate information and keep your sign-in details secure. You are responsible for activity through your account and for entering an email address you are authorized to use when inviting someone.</p>
      </section>
      <section>
        <h2>Acceptable use</h2>
        <p>Do not misuse the service, attempt to access another person’s account or workspace, interfere with the service, or use Wedora for unlawful or harmful activity.</p>
      </section>
      <section>
        <h2>Availability and changes</h2>
        <p>Wedora is under active development. Features may change, become temporarily unavailable, or be removed as the service evolves. We will update these terms when the product changes materially.</p>
      </section>
      <section>
        <h2>Contact</h2>
        <p>Questions about these terms? Contact Wedora:</p>
        <ContactMethod />
      </section>
      <aside className={styles.note}>These plain-language terms describe the current early product. Have an Indian legal professional review them before opening the service to the public.</aside>
    </PublicPage>
  );
}
