"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import styles from "./website.module.css";

type Announcement = { id: string; title: string; body: string; visible: boolean };
type Draft = { slug: string; introduction: string | null; showVenue: boolean; contactText: string | null; livestreamUrl: string | null; livestreamVisible: boolean; publishedAt: string | null; eventIds: string[]; announcements: Announcement[]; events: { id: string; name: string; startsAt: string }[]; canPublish: boolean };
type Fields = { introduction: string; showVenue: boolean; contactText: string; livestreamUrl: string; livestreamVisible: boolean; eventIds: string[] };
const fieldsFrom = (draft: Draft): Fields => ({ introduction: draft.introduction || "", showVenue: draft.showVenue, contactText: draft.contactText || "", livestreamUrl: draft.livestreamUrl || "", livestreamVisible: draft.livestreamVisible, eventIds: [...draft.eventIds].sort() });

async function readResponse(response: Response) {
  const result = await response.json().catch(() => null);
  if (!response.ok) throw new Error(result?.error?.message || "Something went wrong. Please try again.");
  return result;
}

export default function WebsiteEditor({ workspaceId }: { workspaceId: string }) {
  const root = `/api/v1/workspaces/${encodeURIComponent(workspaceId)}`;
  const [draft, setDraft] = useState<Draft | null>(null);
  const [fields, setFields] = useState<Fields | null>(null);
  const [savedFields, setSavedFields] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [announcement, setAnnouncement] = useState<{ id?: string; title: string; body: string; visible: boolean } | null>(null);
  const [publication, setPublication] = useState<"publish" | "unpublish" | null>(null);

  const load = useCallback(async () => {
    setError("");
    try {
      const result = await readResponse(await fetch(`${root}/website`, { cache: "no-store" }));
      const next: Draft = result.data;
      setDraft(next); setFields(fieldsFrom(next)); setSavedFields(JSON.stringify(fieldsFrom(next)));
    } catch (cause) { setError(cause instanceof Error ? cause.message : "We couldn't load the editor."); }
  }, [root]);
  useEffect(() => { const timer = window.setTimeout(() => void load(), 0); return () => window.clearTimeout(timer); }, [load]);
  useEffect(() => { if (!notice) return; const timer = window.setTimeout(() => setNotice(""), 4000); return () => window.clearTimeout(timer); }, [notice]);

  const dirty = !!fields && JSON.stringify({ ...fields, eventIds: [...fields.eventIds].sort() }) !== savedFields;
  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); if (!fields) return;
    setBusy(true); setError(""); setNotice("");
    try {
      await readResponse(await fetch(`${root}/website`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(fields) }));
      setSavedFields(JSON.stringify({ ...fields, eventIds: [...fields.eventIds].sort() })); setNotice("Website draft saved.");
    } catch (cause) { setError(cause instanceof Error ? cause.message : "We couldn't save your draft."); }
    finally { setBusy(false); }
  }
  async function changePublication() {
    if (!publication || !draft) return;
    setBusy(true); setError(""); setNotice("");
    try {
      const result = await readResponse(await fetch(`${root}/website/publication`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: publication }) }));
      setDraft({ ...draft, publishedAt: result.data.publishedAt }); setNotice(publication === "publish" ? "Website published. Your shared link is ready." : "Website unpublished. The shared link is now unavailable."); setPublication(null);
    } catch (cause) { setError(cause instanceof Error ? cause.message : "We couldn't update publication."); }
    finally { setBusy(false); }
  }
  async function saveAnnouncement(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); if (!announcement || !draft) return;
    setBusy(true); setError("");
    try {
      const result = await readResponse(await fetch(`${root}/announcements${announcement.id ? `/${encodeURIComponent(announcement.id)}` : ""}`, { method: announcement.id ? "PATCH" : "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(announcement) }));
      const next = announcement.id ? draft.announcements.map((item) => item.id === announcement.id ? { ...item, ...announcement } : item) : [...draft.announcements, result.data];
      setDraft({ ...draft, announcements: next }); setAnnouncement(null); setNotice("Announcement saved to the draft.");
    } catch (cause) { setError(cause instanceof Error ? cause.message : "We couldn't save this announcement."); }
    finally { setBusy(false); }
  }
  async function removeAnnouncement(item: Announcement) {
    if (!draft || !window.confirm(`Remove “${item.title}” from the draft?`)) return;
    setBusy(true); setError("");
    try {
      const response = await fetch(`${root}/announcements/${encodeURIComponent(item.id)}`, { method: "DELETE" });
      if (response.status !== 204) await readResponse(response);
      setDraft({ ...draft, announcements: draft.announcements.filter((entry) => entry.id !== item.id) }); setNotice("Announcement removed from the draft.");
    } catch (cause) { setError(cause instanceof Error ? cause.message : "We couldn't remove this announcement."); }
    finally { setBusy(false); }
  }
  async function copyLink() {
    if (!draft) return;
    try { await navigator.clipboard.writeText(`${window.location.origin}/wedding/${draft.slug}`); setNotice("Wedding link copied."); }
    catch { setError("Couldn't copy the link. Open the website and copy its address."); }
  }

  if (!draft || !fields) return <section className={styles.page}><div className={styles.state} role={error ? "alert" : "status"}><strong>{error ? "Website editor couldn’t load" : "Loading your website editor…"}</strong>{error && <><p>{error}</p><button className={styles.secondary} onClick={() => void load()}>Try again</button></>}</div></section>;
  const toggleEvent = (id: string) => setFields({ ...fields, eventIds: fields.eventIds.includes(id) ? fields.eventIds.filter((item) => item !== id) : [...fields.eventIds, id] });
  return <section className={styles.page} aria-labelledby="website-title">
    <header className={styles.heading}><div><p className={styles.eyebrow}>GUEST EXPERIENCE</p><h1 id="website-title">Wedding website</h1><p>Prepare a private draft and share the details your guests need.</p></div><Link className={styles.secondary} href={`/wedding-preview/${encodeURIComponent(workspaceId)}`} target="_blank" aria-disabled={dirty} onClick={(event) => { if (dirty) event.preventDefault(); }}>Preview saved draft ↗</Link></header>
    {notice && <p className={styles.notice} role="status">{notice}</p>}
    {error && !announcement && !publication && <p className={styles.error} role="alert">{error}</p>}
    <div className={styles.layout}>
      <form className={styles.editor} onSubmit={save}>
        <section className={styles.panel}><div className={styles.panelHeading}><div><p className={styles.eyebrow}>01 · INTRODUCTION</p><h2>Welcome your guests</h2></div></div>
          <label className={styles.field}>Invitation message <span>Optional</span><textarea rows={4} maxLength={2000} value={fields.introduction} onChange={(event) => setFields({ ...fields, introduction: event.target.value })} placeholder="Write a short welcome from the couple." /></label>
          <label className={styles.check}><input type="checkbox" checked={fields.showVenue} onChange={(event) => setFields({ ...fields, showVenue: event.target.checked })} /><span><strong>Show venue and location</strong><small>Includes the wedding venue and selected event locations.</small></span></label>
        </section>
        <section className={styles.panel}><div className={styles.panelHeading}><div><p className={styles.eyebrow}>02 · SCHEDULE</p><h2>Choose events to share</h2></div></div><p className={styles.help}>Selected event names, times and descriptions appear on the website. Private instructions and guest lists stay private.</p>
          {draft.events.length ? <div className={styles.eventList}>{draft.events.map((item) => <label className={styles.event} key={item.id}><input type="checkbox" checked={fields.eventIds.includes(item.id)} onChange={() => toggleEvent(item.id)} /><span><strong>{item.name}</strong><small>{new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeStyle: "short", timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone }).format(new Date(item.startsAt))}</small></span></label>)}</div> : <p className={styles.empty}>No events yet. <Link href={`/weddings/${encodeURIComponent(workspaceId)}/events`}>Add an event</Link> to include it here.</p>}
        </section>
        <section className={styles.panel}><div className={styles.panelHeading}><div><p className={styles.eyebrow}>03 · GUEST CONTACT</p><h2>Contact information</h2></div></div><label className={styles.field}>Public contact details <span>Optional</span><textarea rows={3} maxLength={500} value={fields.contactText} onChange={(event) => setFields({ ...fields, contactText: event.target.value })} placeholder="e.g. For travel questions, contact the family coordinator…" /></label><p className={styles.help}>Only the details you enter here will be shared.</p></section>
        <section className={styles.panel}><div className={styles.panelHeading}><div><p className={styles.eyebrow}>04 · LIVESTREAM</p><h2>Share a YouTube stream</h2></div></div>
          <label className={styles.field}>YouTube URL <span>Optional</span><input type="url" value={fields.livestreamUrl} onChange={(event) => setFields({ ...fields, livestreamUrl: event.target.value })} placeholder="https://youtube.com/live/…" /></label>
          <label className={styles.check}><input type="checkbox" checked={fields.livestreamVisible} onChange={(event) => setFields({ ...fields, livestreamVisible: event.target.checked })} /><span><strong>Show livestream</strong><small>Guests choose when to load the YouTube player.</small></span></label>
        </section>
        <div className={styles.saveBar}><span>{dirty ? "You have unsaved changes" : "Draft saved"}</span><button className={styles.primary} disabled={busy || !dirty} type="submit">{busy ? "Saving…" : "Save draft"}</button></div>
      </form>
      <aside className={styles.side}>
        <section className={styles.panel}><p className={styles.eyebrow}>PUBLICATION</p><h2>Website status</h2><div className={`${styles.status} ${draft.publishedAt ? styles.live : ""}`}><i />{draft.publishedAt ? "Published" : "Private draft"}</div>
          <p className={styles.help}>{draft.publishedAt ? "Your shared page stays at the last published version until an admin publishes again." : "The website is only visible to your wedding team until an admin publishes it."}</p>
          {draft.publishedAt && <div className={styles.linkActions}><a className={styles.secondary} href={`/wedding/${draft.slug}`} target="_blank" rel="noreferrer">Open website ↗</a><button className={styles.secondary} type="button" onClick={() => void copyLink()}>Copy link</button></div>}
          {draft.canPublish ? <><button className={styles.primary} type="button" disabled={busy || dirty} onClick={() => { setError(""); setPublication("publish"); }}>{draft.publishedAt ? "Publish latest draft" : "Publish website"}</button>{draft.publishedAt && <button className={styles.textButton} type="button" disabled={busy} onClick={() => { setError(""); setPublication("unpublish"); }}>Unpublish website</button>}</> : <p className={styles.help}>An admin can publish or unpublish this draft.</p>}
          {dirty && <p className={styles.help}>Save your changes before previewing or publishing.</p>}
        </section>
        <section className={styles.panel}><div className={styles.panelHeading}><div><p className={styles.eyebrow}>GUEST UPDATES</p><h2>Announcements</h2></div><button type="button" className={styles.secondary} disabled={busy} onClick={() => { setError(""); setAnnouncement({ title: "", body: "", visible: false }); }}>＋ Add</button></div>
          {draft.announcements.length ? <div className={styles.announcementList}>{draft.announcements.map((item) => <article key={item.id}><strong>{item.title}</strong><small>{item.visible ? "Included when published" : "Hidden in draft"}</small><div><button className={styles.textButton} onClick={() => { setError(""); setAnnouncement(item); }}>Edit</button><button className={styles.textButton} disabled={busy} onClick={() => void removeAnnouncement(item)}>Remove</button></div></article>)}</div> : <p className={styles.help}>Add updates such as arrival guidance or a change of venue.</p>}
        </section>
      </aside>
    </div>
    {(announcement || publication) && <div className={styles.backdrop}><section className={styles.dialog} role="dialog" aria-modal="true" aria-labelledby="dialog-title">
      {announcement ? <form onSubmit={saveAnnouncement}><h2 id="dialog-title">{announcement.id ? "Edit announcement" : "Add announcement"}</h2><label className={styles.field}>Title<input autoFocus required maxLength={120} value={announcement.title} onChange={(event) => setAnnouncement({ ...announcement, title: event.target.value })} /></label><label className={styles.field}>Message<textarea required rows={4} maxLength={2000} value={announcement.body} onChange={(event) => setAnnouncement({ ...announcement, body: event.target.value })} /></label><label className={styles.check}><input type="checkbox" checked={announcement.visible} onChange={(event) => setAnnouncement({ ...announcement, visible: event.target.checked })} /><span>Include when website is published</span></label>{error && <p className={styles.error} role="alert">{error}</p>}<div className={styles.actions}><button type="button" className={styles.secondary} disabled={busy} onClick={() => { setAnnouncement(null); setError(""); }}>Cancel</button><button className={styles.primary} disabled={busy}>{busy ? "Saving…" : "Save announcement"}</button></div></form> : <div><h2 id="dialog-title">{publication === "publish" ? "Publish wedding website?" : "Unpublish website?"}</h2><p>{publication === "publish" ? "Anyone with the link can view the saved draft, including selected events and visible announcements." : "The shared link will stop showing the website. Your draft will remain available."}</p>{error && <p className={styles.error} role="alert">{error}</p>}<div className={styles.actions}><button className={styles.secondary} disabled={busy} onClick={() => { setPublication(null); setError(""); }}>Cancel</button><button className={styles.primary} disabled={busy} onClick={() => void changePublication()}>{busy ? "Updating…" : publication === "publish" ? "Publish" : "Unpublish"}</button></div></div>}
    </section></div>}
  </section>;
}
