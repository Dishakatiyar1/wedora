"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import styles from "./activity.module.css";

type Entry = { id: string; action: string; actorName: string | null; referenceId: string | null; createdAt: string };
export default function ActivityHistory({ workspaceId, timeZone }: { workspaceId: string; timeZone: string }) {
  const [entries, setEntries] = useState<Entry[]>([]);
  const [query, setQuery] = useState("");
  const [search, setSearch] = useState("");
  const [cursor, setCursor] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const root = `/api/v1/workspaces/${encodeURIComponent(workspaceId)}/activity`;
  const load = useCallback(async (after?: string) => {
    setLoading(true); setError("");
    try {
      const params = new URLSearchParams({ q: search });
      if (after) params.set("cursor", after);
      const response = await fetch(`${root}?${params}`, { cache: "no-store" });
      const result = await response.json();
      if (!response.ok) throw new Error(result?.error?.message || "Couldn't load activity.");
      setEntries(previous => after ? [...previous, ...result.data] : result.data);
      setCursor(result.nextCursor);
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Couldn't load activity."); }
    finally { setLoading(false); }
  }, [root, search]);
  useEffect(() => { const timer = setTimeout(() => void load(), 0); return () => clearTimeout(timer); }, [load]);
  function submit(event: FormEvent) { event.preventDefault(); if (search === query.trim()) void load(); else setSearch(query.trim()); }
  const date = new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone });
  const time = new Intl.DateTimeFormat("en-IN", { hour: "numeric", minute: "2-digit", timeZone });
  const groups = new Map<string, Entry[]>();
  for (const entry of entries) {
    const key = date.format(new Date(entry.createdAt));
    groups.set(key, [...(groups.get(key) || []), entry]);
  }
  return <section className={styles.page}>
    <header className={styles.heading}><div><p className={styles.eyebrow}>WORKSPACE</p><h1>Activity history</h1><p>See recent changes made by your wedding team.</p></div>
      <button className={styles.button} disabled={loading} onClick={() => void load()}>Refresh</button></header>
    <div className={styles.panel}>
      <form className={styles.search} onSubmit={submit}><label htmlFor="activity-search">Search activity</label>
        <div><input id="activity-search" value={query} maxLength={100} onChange={e => setQuery(e.target.value)} placeholder="Search actions or team members" /><button className={styles.button} disabled={loading}>Search</button></div></form>
      {error && <p className={styles.error} role="alert">{error} <button className={styles.button} onClick={() => void load()}>Retry</button></p>}
      {loading && <p className={styles.muted} role="status">Loading workspace activity…</p>}
      {!loading && !error && !entries.length && <p className={styles.empty}>{search ? "No activity matches your search." : "Your team’s changes will appear here as you use Wedora."}</p>}
      {[...groups].map(([day, items]) => <section key={day} className={styles.group}><h2>{day}</h2>
        {items.map(item => <article className={styles.entry} key={item.id}><span className={styles.dot} aria-hidden="true" />
          <div><strong>{item.action}</strong><p>{item.actorName || "Workspace guest"}</p></div><time dateTime={item.createdAt}>{time.format(new Date(item.createdAt))}</time></article>)}
      </section>)}
      {cursor && <button className={styles.button} disabled={loading} onClick={() => void load(cursor)}>Load older activity</button>}
    </div>
  </section>;
}
