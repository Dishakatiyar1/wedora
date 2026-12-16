"use client";

/* eslint-disable @next/next/no-img-element */
import { useEffect, useRef, useState } from "react";
import styles from "./gallery.module.css";

export type ViewerPhoto = { id: string; src: string; caption: string | null };
export default function PhotoViewer({ photos }: { photos: ViewerPhoto[] }) {
  const [index, setIndex] = useState<number | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const current = index === null ? null : photos[index];
  useEffect(() => {
    if (index !== null && !dialog.current?.open) dialog.current?.showModal();
    if (index === null && dialog.current?.open) dialog.current.close();
  }, [index]);
  function step(direction: number) {
    setIndex(value => value === null ? null : (value + direction + photos.length) % photos.length);
  }
  return <>
    <div className={styles.thumbnails}>{photos.map((photo, i) =>
      <button type="button" key={photo.id} className={styles.thumbnail} onClick={() => setIndex(i)} aria-label={`View ${photo.caption || `photo ${i + 1}`} full screen`}>
        <img src={`${photo.src}?size=thumb`} alt={photo.caption || ""} loading="lazy" />
      </button>)}</div>
    <dialog ref={dialog} className={styles.viewer} aria-label="Full-screen photo viewer" onClose={() => setIndex(null)}
      onKeyDown={event => { if (event.key === "ArrowRight") { event.preventDefault(); step(1); } if (event.key === "ArrowLeft") { event.preventDefault(); step(-1); } }}>
      {current && <><button className={styles.closeViewer} onClick={() => setIndex(null)} aria-label="Close viewer">✕</button>
        <div className={styles.viewerImage}><img src={current.src} alt={current.caption || "Wedding photograph"} /></div>
        <div className={styles.viewerBar}><button onClick={() => step(-1)} disabled={photos.length < 2} aria-label="Previous photo">←</button>
          <div><span>{current.caption || "Wedding photograph"}</span><small>{(index ?? 0) + 1} / {photos.length}</small></div>
          <button onClick={() => step(1)} disabled={photos.length < 2} aria-label="Next photo">→</button></div></>}
    </dialog>
  </>;
}
