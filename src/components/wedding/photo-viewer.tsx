"use client";

/* eslint-disable @next/next/no-img-element */
import { useEffect, useRef, useState } from "react";
import styles from "./gallery.module.css";

export type ViewerPhoto = { id: string; src: string; caption: string | null };

function ViewerImage({ photo }: { photo: ViewerPhoto }) {
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const [attempt, setAttempt] = useState(0);
  return <div className={styles.viewerImage} aria-busy={status === "loading"}>
    {status === "loading" && <span role="status">Loading photo…</span>}
    {status === "error" ? <div className={styles.viewerError} role="alert">
      <span>Photo could not be loaded.</span>
      <button type="button" onClick={() => { setStatus("loading"); setAttempt(value => value + 1); }}>Try again</button>
    </div> : <img key={attempt} src={photo.src} alt={photo.caption || "Wedding photograph"}
      className={status === "ready" ? styles.imageReady : styles.imageLoading}
      onLoad={() => setStatus("ready")} onError={() => setStatus("error")} />}
  </div>;
}

export default function PhotoViewer({ photos }: { photos: ViewerPhoto[] }) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const index = photos.findIndex(photo => photo.id === selectedId);
  const current = index < 0 ? null : photos[index];
  const isOpen = Boolean(current);
  useEffect(() => {
    const element = dialog.current;
    if (!element) return;
    if (isOpen && !element.open) element.showModal();
    if (!isOpen && element.open) element.close();
  }, [isOpen]);
  function step(direction: number) {
    if (index < 0 || photos.length < 2) return;
    setSelectedId(photos[(index + direction + photos.length) % photos.length].id);
  }
  return <>
    <div className={styles.thumbnails}>{photos.map((photo, i) =>
      <button type="button" key={photo.id} className={styles.thumbnail} onClick={() => setSelectedId(photo.id)} aria-label={`View ${photo.caption || `photo ${i + 1}`} full screen`}>
        <img src={`${photo.src}${photo.src.includes("?") ? "&" : "?"}size=thumb`} alt="" loading="lazy" />
      </button>)}</div>
    <dialog ref={dialog} className={styles.viewer} aria-label="Full-screen photo viewer" onClose={() => setSelectedId(null)}
      onKeyDown={event => {
        if (event.key === "ArrowRight") { event.preventDefault(); step(1); }
        if (event.key === "ArrowLeft") { event.preventDefault(); step(-1); }
      }}>
      {current && <>
        <button type="button" className={styles.closeViewer} onClick={() => setSelectedId(null)} aria-label="Close viewer">✕</button>
        <ViewerImage key={current.id} photo={current} />
        <div className={styles.viewerBar}>
          <button type="button" onClick={() => step(-1)} disabled={photos.length < 2} aria-label="Previous photo">←</button>
          <div aria-live="polite"><span title={current.caption || undefined}>{current.caption || `Photo ${index + 1}`}</span><small>{index + 1} / {photos.length}</small></div>
          <button type="button" onClick={() => step(1)} disabled={photos.length < 2} aria-label="Next photo">→</button>
        </div>
      </>}
    </dialog>
  </>;
}
