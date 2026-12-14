import type { Metadata } from "next";
import { ContactMethod, PublicPage } from "../public-page";
import styles from "../public-page.module.css";

export const metadata: Metadata = {
  title: "Contact | Wedora",
  description: "Contact Wedora about your account or wedding workspace.",
};

export default function ContactPage() {
  return (
    <PublicPage eyebrow="We’re here to help" title="Contact Wedora" description="For account, invitation, or privacy questions, contact our support team.">
      <section className={styles.contactCard}>
        <p>Support email</p>
        <ContactMethod />
      </section>
    </PublicPage>
  );
}
