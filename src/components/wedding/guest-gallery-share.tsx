"use client";

import Image from "next/image";
import { useState } from "react";
import styles from "./gallery.module.css";

export default function GuestGalleryShare({ url, qrCode }: { url: string; qrCode: string }) {
  const [message, setMessage] = useState("");

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(url);
      setMessage("Gallery link copied.");
    } catch {
      setMessage("Copy the link from the field below.");
    }
  }

  return <div className={styles.guestShare}>
    <Image src={qrCode} alt="QR code for the guest gallery" width={180} height={180} unoptimized className={styles.guestQr} />
    <div className={styles.shareDetails}>
      <h3>Share the upload QR code</h3>
      <p className={styles.muted}>Guests can scan this code to open the gallery and add photos without signing in.</p>
      <label className={styles.shareLabel}>Guest gallery link
        <input value={url} readOnly onFocus={event => event.currentTarget.select()} />
      </label>
      <div className={styles.actions}>
        <button type="button" className={styles.secondary} onClick={() => void copyLink()}>Copy link</button>
        <a className={styles.secondary} href={qrCode} download="wedora-guest-gallery-qr.png">Download QR code</a>
      </div>
      {message && <p className={styles.muted} role="status">{message}</p>}
    </div>
  </div>;
}
