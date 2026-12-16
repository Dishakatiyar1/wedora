"use client";

import { useEffect, useState } from "react";
import styles from "./public-wedding.module.css";

export default function WeddingCountdown({ date, timeZone }: { date: string; timeZone: string }) {
  const [days, setDays] = useState<number | null>(null);
  useEffect(() => {
    function update() {
      const parts = Object.fromEntries(new Intl.DateTimeFormat("en", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(new Date()).map((part) => [part.type, part.value]));
      setDays(Math.round((Date.parse(`${date}T00:00:00Z`) - Date.parse(`${parts.year}-${parts.month}-${parts.day}T00:00:00Z`)) / 86_400_000));
    }
    update();
    const timer = window.setInterval(update, 60_000);
    return () => window.clearInterval(timer);
  }, [date, timeZone]);
  if (days === null || days < 0) return null;
  return <div className={styles.countdown}><strong>{days === 0 ? "Today" : days}</strong><span>{days === 0 ? "is the celebration" : days === 1 ? "day to go" : "days to go"}</span></div>;
}
