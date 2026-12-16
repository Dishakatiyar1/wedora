"use client";

import { useState } from "react";
import styles from "./public-wedding.module.css";

export default function LivestreamPlayer({ videoId }: { videoId: string }) {
  const [playing, setPlaying] = useState(false);
  return <div className={styles.player}>
    {playing ? <iframe src={`https://www.youtube-nocookie.com/embed/${videoId}?autoplay=1`} title="Wedding livestream" allow="accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture; web-share" allowFullScreen referrerPolicy="strict-origin-when-cross-origin" /> : <button type="button" onClick={() => setPlaying(true)}><span aria-hidden="true">▶</span> Load YouTube player</button>}
    <a href={`https://www.youtube.com/watch?v=${videoId}`} target="_blank" rel="noreferrer">Watch on YouTube ↗</a>
  </div>;
}
