"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import GalleryUpload, { galleryRequest } from "@/components/wedding/gallery-upload";
import PhotoViewer from "@/components/wedding/photo-viewer";
import GuestGalleryShare from "@/components/wedding/guest-gallery-share";
import styles from "@/components/wedding/gallery.module.css";

type Album = { id: string; title: string; description: string | null; eventId: string | null; published: boolean };
type Photo = { id: string; albumId: string | null; caption: string | null; status: string };
type Data = { albums: Album[]; photos: Photo[]; events: { id: string; name: string }[]; uploadsEnabled: boolean; publicSlug: string | null; guestGalleryUrl: string | null; qrCode: string | null };
const blank = { id: "", title: "", description: "", eventId: "", published: false };

export default function GalleryWorkspace({ workspaceId }: { workspaceId: string }) {
  const root = `/api/v1/workspaces/${encodeURIComponent(workspaceId)}/gallery`;
  const [data, setData] = useState<Data | null>(null);
  const [selected, setSelected] = useState("");
  const [form, setForm] = useState<typeof blank | null>(null);
  const [upload, setUpload] = useState(false);
  const [settings, setSettings] = useState(false);
  const [manage, setManage] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const load = useCallback(async () => {
    try { const result = await galleryRequest(root); setData(result.data); setError(""); }
    catch (cause) { setError(cause instanceof Error ? cause.message : "Couldn't load the gallery."); }
  }, [root]);
  useEffect(() => { const timer = setTimeout(() => void load(), 0); return () => clearTimeout(timer); }, [load]);
  async function action(url: string, method: string, body?: unknown) {
    setBusy(true); setError(""); setNotice("");
    try {
      await galleryRequest(url, { method, ...(body ? { headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) } : {}) });
      setForm(null); setNotice("Gallery updated."); await load();
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Couldn't update the gallery."); }
    finally { setBusy(false); }
  }
  function save(event: FormEvent) { event.preventDefault(); if (form) void action(root, "POST", form); }
  const album = data?.albums.find(item => item.id === selected);
  const photos = (data?.photos || []).filter(photo => photo.status === "PUBLISHED");
  const photoUrl = (id: string) => `${root}/photos/${encodeURIComponent(id)}`;
  const groups = (data?.albums || []).filter(item => !selected || item.id === selected);
  return <section className={`${styles.page} ${styles.workspace}`}>
    <header className={styles.heading}><div><p className={styles.eyebrow}>CELEBRATION</p><h1>Wedding gallery</h1><p>Browse photographs by album.</p></div>
      {data && <div className={styles.actions}><button className={styles.secondary} onClick={() => setSettings(!settings)}>Guest uploads</button>
        <button className={styles.primary} onClick={() => { setForm(blank); setUpload(false); }}>Add album</button></div>}</header>
    {error && <p className={styles.error} role="alert">{error} {!data && <button className={styles.secondary} onClick={() => void load()}>Try again</button>}</p>}
    {notice && <p className={styles.notice} role="status">{notice}</p>}
    {!data ? <p role="status">Loading your wedding gallery…</p> : <div className={styles.stack}>
      {settings && <section className={`${styles.panel} ${styles.stack}`}><h2>Guest uploads</h2>
        <p className={styles.muted}>Guests can add photos directly to published albums when uploads are enabled.</p>
        <div className={styles.actions}><button className={styles.secondary} disabled={busy} onClick={() => void action(root, "POST", { action: "uploads", enabled: !data.uploadsEnabled })}>{data.uploadsEnabled ? "Disable guest uploads" : "Enable guest uploads"}</button>
          {data.publicSlug && <a className={styles.link} href={`/gallery/${data.publicSlug}`} target="_blank" rel="noreferrer">Open guest gallery ↗</a>}</div>
        {!data.publicSlug && <p className={styles.muted}>Publish the wedding website to share the gallery.</p>}
        {data.qrCode && data.guestGalleryUrl && <GuestGalleryShare url={data.guestGalleryUrl} qrCode={data.qrCode} />}
        {data.publicSlug && !data.albums.some(item => item.published) && <p className={styles.muted}>Publish at least one album to generate the guest QR code.</p>}
        {data.publicSlug && data.albums.some(item => item.published) && !data.uploadsEnabled && <p className={styles.muted}>Enable guest uploads to generate the QR code.</p>}
        {data.publicSlug && data.uploadsEnabled && data.albums.some(item => item.published) && !data.qrCode && <p className={styles.muted}>The guest QR code is unavailable. Check the public app URL in your deployment settings.</p>}
      </section>}
      {form && <form className={`${styles.panel} ${styles.form}`} onSubmit={save}><h2>{form.id ? "Edit album" : "Create album"}</h2>
        <label>Album name<input required maxLength={120} value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} /></label>
        <label>Description<textarea maxLength={1000} value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} /></label>
        <label>Related event<select value={form.eventId} onChange={e => setForm({ ...form, eventId: e.target.value })}><option value="">No event</option>{data.events.map(e => <option key={e.id} value={e.id}>{e.name}</option>)}</select></label>
        <label><span><input type="checkbox" checked={form.published} onChange={e => setForm({ ...form, published: e.target.checked })} /> Publish album on wedding website</span></label>
        <div className={styles.actions}><button className={styles.primary} disabled={busy}>Save album</button><button type="button" className={styles.secondary} onClick={() => setForm(null)}>Cancel</button></div>
      </form>}
      <div className={styles.galleryToolbar}>
        <div className={styles.albumFilter}>
          <label htmlFor="gallery-album-filter">Album</label>
          <select id="gallery-album-filter" value={selected} onChange={event => { setSelected(event.target.value); setManage(false); }}>
            <option value="">All albums</option>
            {data.albums.map(item => <option key={item.id} value={item.id}>{item.title}</option>)}
          </select>
        </div>
        <div className={styles.toolbarActions}><button className={styles.primary} disabled={!data.albums.length} onClick={() => setUpload(!upload)}>{upload ? "Close upload" : "Upload photo"}</button>
          <button className={styles.secondary} onClick={() => setManage(!manage)}>{manage ? "Done managing" : "Manage photos"}</button></div>
      </div>
      {upload && <div className={styles.panel}><GalleryUpload url={`${root}/photos`} albums={album ? [album] : data.albums} onSaved={() => { setUpload(false); void load(); }} /></div>}
      {!groups.length && <p className={`${styles.panel} ${styles.empty}`}>Create an album to start adding photographs.</p>}
      {groups.map(item => {
        const entries = photos.filter(photo => photo.albumId === item.id);
        return <section className={styles.albumGroup} key={item.id}>
          <div className={styles.row}><div><h2>{item.title}</h2><p className={styles.muted}>{entries.length} photos · {item.published ? "Public album" : "Private album"}</p></div>
            <button className={styles.secondary} onClick={() => setForm({ ...item, description: item.description || "", eventId: item.eventId || "" })}>Edit album</button></div>
          {entries.length ? <PhotoViewer photos={entries.map(photo => ({ ...photo, src: photoUrl(photo.id) }))} /> : <p className={styles.empty}>No photos in this album yet.</p>}
          {manage && entries.map(photo => <div className={styles.manageRow} key={photo.id}><span>{photo.caption || "Untitled photo"}</span>
            <select aria-label="Move photo to album" value={photo.albumId || ""} disabled={busy} onChange={e => void action(photoUrl(photo.id), "PATCH", { status: "PUBLISHED", albumId: e.target.value })}>{data.albums.map(a => <option key={a.id} value={a.id}>{a.title}</option>)}</select>
            <button className={styles.secondary} disabled={busy} onClick={() => { if (confirm("Permanently delete this photo?")) void action(photoUrl(photo.id), "DELETE"); }}>Delete</button></div>)}
          {manage && !entries.length && <button className={styles.secondary} disabled={busy} onClick={() => { if (confirm("Delete this empty album?")) { void action(`${root}?id=${encodeURIComponent(item.id)}`, "DELETE"); setSelected(""); } }}>Delete empty album</button>}
        </section>;
      })}
    </div>}
  </section>;
}
