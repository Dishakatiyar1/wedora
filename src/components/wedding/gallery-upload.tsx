"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import styles from "./gallery.module.css";

export async function galleryRequest(url: string, options?: RequestInit) {
  const response = await fetch(url, { cache: "no-store", ...options });
  const result = await response.json().catch(() => null);
  if (!response.ok) throw new Error(result?.error?.message || "Something went wrong. Please try again.");
  return result;
}

export default function GalleryUpload({ url, albums, guest = false, onSaved }: {
  url: string; albums: { id: string; title: string }[]; guest?: boolean; onSaved?: () => void;
}) {
  const [busy, setBusy] = useState(false);
  const router = useRouter();
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const file = new FormData(form).get("photo");
    setError(""); setMessage("");
    if (!(file instanceof File) || file.size > 5 * 1024 * 1024) { setError("Choose a photo up to 5 MB."); return; }
    setBusy(true);
    try {
      await galleryRequest(url, { method: "POST", body: new FormData(form) });
      form.reset(); setMessage("Photo added to the album."); onSaved?.(); if (guest) router.refresh();
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Upload failed. Try again."); }
    finally { setBusy(false); }
  }
  return <form className={styles.form} onSubmit={submit}>
    <label>Album<select name="albumId" required defaultValue={albums.length === 1 ? albums[0].id : ""}><option value="" disabled>Choose an album</option>{albums.map((album) => <option key={album.id} value={album.id}>{album.title}</option>)}</select></label>
    <label>Photo<input name="photo" type="file" accept="image/jpeg,image/png,image/webp" required /></label>
    <small>JPEG, PNG or WebP, up to 5 MB.</small>
    <label>Caption <span>(optional)</span><input name="caption" maxLength={300} /></label>
    <button className={styles.primary} disabled={busy || !albums.length}>{busy ? "Uploading…" : guest ? "Add to album" : "Upload photo"}</button>
    {error && <p className={styles.error} role="alert">{error}</p>}
    {message && <p className={styles.notice} role="status">{message}</p>}
  </form>;
}
