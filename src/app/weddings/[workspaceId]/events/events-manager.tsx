"use client";

import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import { dateTimeLocalToIso, dateToTimeZoneInputValue } from "@/lib/event-date-time";
import styles from "./events.module.css";

type WeddingEvent = {
  id: string;
  name: string;
  description: string | null;
  startsAt: string;
  endsAt: string | null;
  venue: string | null;
  location: string | null;
  instructions: string | null;
  guestCount: number;
};
type EventGuest = { id: string; fullName: string; partySize: number; group: { id: string; name: string } | null; included: boolean };
type EventForm = { name: string; description: string; startsAt: string; endsAt: string; venue: string; location: string; instructions: string };
const emptyForm: EventForm = { name: "", description: "", startsAt: "", endsAt: "", venue: "", location: "", instructions: "" };

function dateLabel(value: string, timeZone: string) {
  return new Intl.DateTimeFormat("en-IN", { day: "2-digit", month: "short", timeZone }).format(new Date(value));
}
function timeLabel(value: string, timeZone: string) {
  return new Intl.DateTimeFormat("en-IN", { hour: "numeric", minute: "2-digit", hour12: true, timeZone }).format(new Date(value));
}
function dateRangeLabel(events: WeddingEvent[], timeZone: string) {
  if (!events.length) return "Add the ceremonies and gatherings that make up your wedding.";
  const first = events[0].startsAt;
  const last = events[events.length - 1].startsAt;
  return `${dateLabel(first, timeZone)}${new Date(first).toLocaleDateString("en-IN", { timeZone }) === new Date(last).toLocaleDateString("en-IN", { timeZone }) ? "" : ` – ${dateLabel(last, timeZone)}`} · ${timeZone}`;
}

export default function EventsManager({ workspaceId, timeZone }: { workspaceId: string; timeZone: string }) {
  const api = `/api/v1/workspaces/${encodeURIComponent(workspaceId)}/events`;
  const [events, setEvents] = useState<WeddingEvent[]>([]);
  const [totalGuests, setTotalGuests] = useState(0);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [dialog, setDialog] = useState<"create" | "edit" | null>(null);
  const [editing, setEditing] = useState<WeddingEvent | null>(null);
  const [form, setForm] = useState<EventForm>(emptyForm);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");
  const [manageEvent, setManageEvent] = useState<WeddingEvent | null>(null);
  const [guests, setGuests] = useState<EventGuest[]>([]);
  const [guestSearch, setGuestSearch] = useState("");
  const [guestLoading, setGuestLoading] = useState(false);
  const [guestError, setGuestError] = useState("");
  const [busyGuestId, setBusyGuestId] = useState("");
  const [deletingId, setDeletingId] = useState("");
  const [toast, setToast] = useState("");

  const loadEvents = useCallback(async () => {
    try {
      const response = await fetch(api, { cache: "no-store" });
      const result = await response.json().catch(() => null);
      if (!response.ok) throw new Error(result?.error?.message || "We couldn't load your wedding events.");
      setEvents(result.data);
      setTotalGuests(result.meta?.totalGuests ?? 0);
    } catch (error) {
      setLoadError(error instanceof Error ? error.message : "We couldn't load your wedding events.");
    } finally {
      setLoading(false);
    }
  }, [api]);

  useEffect(() => {
    const timer = window.setTimeout(() => { void loadEvents(); }, 0);
    return () => window.clearTimeout(timer);
  }, [loadEvents]);
  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(""), 3500);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const includedCount = useMemo(() => guests.filter((guest) => guest.included).length, [guests]);
  const visibleGuests = useMemo(() => guests.filter((guest) => `${guest.fullName} ${guest.group?.name || ""}`.toLocaleLowerCase().includes(guestSearch.toLocaleLowerCase())), [guests, guestSearch]);

  function openCreate() {
    setEditing(null);
    setForm(emptyForm);
    setFormError("");
    setDialog("create");
  }

  function openEdit(event: WeddingEvent) {
    setEditing(event);
    setForm({
      name: event.name,
      description: event.description || "",
      startsAt: dateToTimeZoneInputValue(event.startsAt, timeZone),
      endsAt: event.endsAt ? dateToTimeZoneInputValue(event.endsAt, timeZone) : "",
      venue: event.venue || "",
      location: event.location || "",
      instructions: event.instructions || "",
    });
    setFormError("");
    setDialog("edit");
  }

  async function saveEvent(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;
    setSaving(true);
    setFormError("");
    try {
      if (!form.name.trim()) throw new Error("Enter an event name.");
      if (!form.startsAt) throw new Error("Choose a start date and time.");
      const payload = {
        name: form.name,
        description: form.description,
        startsAt: dateTimeLocalToIso(form.startsAt, timeZone),
        endsAt: form.endsAt ? dateTimeLocalToIso(form.endsAt, timeZone) : null,
        venue: form.venue,
        location: form.location,
        instructions: form.instructions,
      };
      const response = await fetch(editing ? `${api}/${encodeURIComponent(editing.id)}` : api, {
        method: editing ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const result = await response.json().catch(() => null);
      if (!response.ok) throw new Error(result?.error?.message || "We couldn't save this event.");
      if (editing) setEvents((current) => current.map((item) => item.id === editing.id ? result.data : item).sort((a, b) => Date.parse(a.startsAt) - Date.parse(b.startsAt)));
      else setEvents((current) => [...current, result.data].sort((a, b) => Date.parse(a.startsAt) - Date.parse(b.startsAt)));
      setDialog(null);
      setToast(editing ? "Event details saved." : "Event created. Existing guests were included by default.");
    } catch (error) {
      setFormError(error instanceof Error ? error.message : "We couldn't save this event. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  async function openGuestList(event: WeddingEvent) {
    setManageEvent(event);
    setGuests([]);
    setGuestSearch("");
    setGuestError("");
    setGuestLoading(true);
    try {
      const response = await fetch(`${api}/${encodeURIComponent(event.id)}/guests`, { cache: "no-store" });
      const result = await response.json().catch(() => null);
      if (!response.ok) throw new Error(result?.error?.message || "We couldn't load this event's guest list.");
      setGuests(result.data);
    } catch (error) {
      setGuestError(error instanceof Error ? error.message : "We couldn't load this event's guest list.");
    } finally {
      setGuestLoading(false);
    }
  }

  async function toggleGuest(guest: EventGuest) {
    if (!manageEvent || busyGuestId) return;
    setBusyGuestId(guest.id);
    setGuestError("");
    try {
      const response = await fetch(`${api}/${encodeURIComponent(manageEvent.id)}/guests/${encodeURIComponent(guest.id)}`, { method: guest.included ? "DELETE" : "PUT" });
      const result = await response.json().catch(() => null);
      if (!response.ok) throw new Error(result?.error?.message || "We couldn't update this guest's event assignment.");
      setGuests((current) => current.map((item) => item.id === guest.id ? { ...item, included: result.data.included } : item));
      setEvents((current) => current.map((item) => item.id === manageEvent.id ? { ...item, guestCount: item.guestCount + (result.data.included ? 1 : -1) } : item));
      setManageEvent((current) => current ? { ...current, guestCount: current.guestCount + (result.data.included ? 1 : -1) } : current);
    } catch (error) {
      setGuestError(error instanceof Error ? error.message : "We couldn't update this event guest list.");
    } finally {
      setBusyGuestId("");
    }
  }

  async function deleteEvent(event: WeddingEvent) {
    if (deletingId) return;
    if (!window.confirm(`Delete “${event.name}”? Its guest assignments will also be removed. This cannot be undone.`)) return;
    setDeletingId(event.id);
    try {
      const response = await fetch(`${api}/${encodeURIComponent(event.id)}`, { method: "DELETE" });
      const result = response.status === 204 ? null : await response.json().catch(() => null);
      if (!response.ok) throw new Error(result?.error?.message || "We couldn't delete this event.");
      setEvents((current) => current.filter((item) => item.id !== event.id));
      if (manageEvent?.id === event.id) setManageEvent(null);
      setToast("Event deleted.");
    } catch (error) {
      setToast(error instanceof Error ? error.message : "We couldn't delete this event.");
    } finally {
      setDeletingId("");
    }
  }

  const range = dateRangeLabel(events, timeZone);

  return <section className={styles.page} aria-labelledby="events-title">
    <div className={styles.headingRow}>
      <div><p className={styles.kicker}>YOUR WEDDING SCHEDULE</p><h1 id="events-title">Wedding events</h1><p className={styles.subtitle}>{range}</p></div>
      <button className={styles.primaryButton} type="button" onClick={openCreate}><span aria-hidden="true">＋</span> Create event</button>
    </div>
    {toast && <p className={styles.toast} role="status" aria-live="polite">{toast}</p>}
    {loadError ? <div className={styles.statusBox} role="alert"><strong>Events couldn’t load</strong><span>{loadError}</span><button className={styles.secondaryButton} type="button" onClick={() => { setLoadError(""); setLoading(true); void loadEvents(); }}>Try again</button></div> : null}
    {!loadError && loading ? <div className={styles.statusBox} role="status" aria-live="polite"><strong>Loading your event schedule…</strong></div> : null}
    {!loadError && !loading && events.length === 0 ? <div className={styles.empty}>
      <span className={styles.emptyIcon} aria-hidden="true">✳</span><h2>Your wedding schedule starts here</h2>
      <p>Add ceremonies and gatherings with their time and venue. Your current guests will be included automatically, and you can adjust each event’s list anytime.</p>
      <button className={styles.primaryButton} type="button" onClick={openCreate}>Create your first event <span aria-hidden="true">→</span></button>
    </div> : null}
    {!loadError && !loading && events.length > 0 ? <>
      <div className={styles.listHeader}><div><h2>{events.length} {events.length === 1 ? "event" : "events"}</h2><p>Existing guests are included by default. Event guest lists stay independent.</p></div><span className={styles.timeZone}>Local wedding time · {timeZone}</span></div>
      <div className={styles.eventList}>
        {events.map((event) => <article className={styles.eventCard} key={event.id}>
          <div className={styles.eventDate}><strong>{dateLabel(event.startsAt, timeZone).split(" ")[0]}</strong><span>{dateLabel(event.startsAt, timeZone).split(" ")[1]}</span></div>
          <div className={styles.eventDetails}>
            <div className={styles.eventTitleRow}><h3>{event.name}</h3><span className={styles.guestCount}>{event.guestCount} {event.guestCount === 1 ? "guest" : "guests"}</span></div>
            <p className={styles.eventTime}>{timeLabel(event.startsAt, timeZone)}{event.endsAt ? ` – ${timeLabel(event.endsAt, timeZone)}` : ""}</p>
            {(event.venue || event.location) && <p className={styles.eventLocation}><span aria-hidden="true">⌖</span> {[event.venue, event.location].filter(Boolean).join(" · ")}</p>}
            {event.description && <p className={styles.eventDescription}>{event.description}</p>}
            <div className={styles.eventActions}>
              <button className={styles.textButton} type="button" onClick={() => void openGuestList(event)}>Manage guests</button>
              <button className={styles.textButton} type="button" onClick={() => openEdit(event)}>Edit</button>
              <button className={`${styles.textButton} ${styles.deleteButton}`} type="button" disabled={deletingId === event.id} onClick={() => void deleteEvent(event)}>{deletingId === event.id ? "Deleting…" : "Delete"}</button>
            </div>
          </div>
        </article>)}
      </div>
    </> : null}

    {dialog && <div className={styles.backdrop} onMouseDown={(event) => { if (event.target === event.currentTarget && !saving) setDialog(null); }}>
      <section className={styles.modal} role="dialog" aria-modal="true" aria-labelledby="event-form-title">
        <header className={styles.modalHeader}><div><p className={styles.kicker}>{dialog === "create" ? "ADD TO YOUR SCHEDULE" : "UPDATE YOUR SCHEDULE"}</p><h2 id="event-form-title">{dialog === "create" ? "Create event" : "Edit event"}</h2><p>{dialog === "create" ? "Add a wedding ceremony or gathering." : "Update this event’s details."}</p></div><button className={styles.closeButton} type="button" aria-label="Close event form" onClick={() => setDialog(null)} disabled={saving}>×</button></header>
        <form className={styles.form} noValidate onSubmit={saveEvent} aria-busy={saving}>
          <label>Event name <span>*</span><input autoFocus maxLength={100} value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} placeholder="e.g. Haldi ceremony" required /><small>Shown on your schedule and guest invitations.</small></label>
          <label>Description <small className={styles.optional}>(optional)</small><textarea rows={2} maxLength={2000} value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} placeholder="A brief note about what guests can expect." /></label>
          <div className={styles.formGrid}>
            <label>Start date and time <span>*</span><input type="datetime-local" value={form.startsAt} onChange={(event) => setForm({ ...form, startsAt: event.target.value })} required /><small>Local wedding time ({timeZone}).</small></label>
            <label>End date and time <small className={styles.optional}>(optional)</small><input type="datetime-local" value={form.endsAt} onChange={(event) => setForm({ ...form, endsAt: event.target.value })} /><small>Leave blank if there is no fixed end.</small></label>
          </div>
          <label>Venue name <small className={styles.optional}>(optional)</small><input maxLength={160} value={form.venue} onChange={(event) => setForm({ ...form, venue: event.target.value })} placeholder="e.g. Poolside Lawn" /></label>
          <label>Venue address <small className={styles.optional}>(optional)</small><input maxLength={300} value={form.location} onChange={(event) => setForm({ ...form, location: event.target.value })} placeholder="City, street address, or directions" /></label>
          <label>Additional instructions <small className={styles.optional}>(optional)</small><textarea rows={2} maxLength={2000} value={form.instructions} onChange={(event) => setForm({ ...form, instructions: event.target.value })} placeholder="Dress code, gate entry, or family arrival notes." /></label>
          <div className={styles.guestInclusion}>
            <div className={styles.guestInclusionTitle}><span className={styles.groupIcon} aria-hidden="true">♧</span><span><strong>Guest inclusion</strong><small>{dialog === "create" ? "All existing wedding guests will be included by default." : "This event has its own guest list."}</small></span></div>
            {dialog === "edit" && editing ? <button className={styles.inlineAction} type="button" onClick={() => { setDialog(null); void openGuestList(editing); }}>Manage guest list</button> : null}
            <p>Changes to this event’s guest list won’t affect other events. RSVP is tracked for the overall wedding, not per event.</p>
            <span className={styles.timeZone}>{dialog === "create" ? `${totalGuests} current ${totalGuests === 1 ? "guest" : "guests"} will be included automatically when the event is created.` : "New guests added to the wedding are automatically included in this event."}</span>
          </div>
          {formError && <p className={styles.formError} role="alert" aria-live="polite">{formError}</p>}
          <footer className={styles.formActions}><button className={styles.secondaryButton} type="button" onClick={() => setDialog(null)} disabled={saving}>Cancel</button><button className={styles.primaryButton} type="submit" disabled={saving}>{saving ? "Saving event…" : dialog === "create" ? "Create event" : "Save changes"}</button></footer>
        </form>
      </section>
    </div>}

    {manageEvent && <div className={styles.backdrop} onMouseDown={(event) => { if (event.target === event.currentTarget && !busyGuestId) setManageEvent(null); }}>
      <section className={`${styles.modal} ${styles.guestModal}`} role="dialog" aria-modal="true" aria-labelledby="guest-list-title">
        <header className={styles.modalHeader}><div><p className={styles.kicker}>EVENT GUEST LIST</p><h2 id="guest-list-title">{manageEvent.name}</h2><p>{includedCount} of {guests.length} guests included · Wedding RSVP stays overall.</p></div><button className={styles.closeButton} type="button" aria-label="Close guest list" onClick={() => setManageEvent(null)} disabled={!!busyGuestId}>×</button></header>
        {guestError && <p className={styles.formError} role="alert" aria-live="polite">{guestError}</p>}
        <label className={styles.searchLabel}>Find a guest<input type="search" value={guestSearch} onChange={(event) => setGuestSearch(event.target.value)} placeholder="Search name or family" /></label>
        <p className={styles.assignmentNote}>Removing a guest here affects only this event. Add guests without email or phone to the guest directory first if you want them on this list.</p>
        {guestLoading ? <div className={styles.statusBox} role="status">Loading wedding guests…</div> : guests.length === 0 ? <div className={styles.emptyGuests}><strong>No guests in this wedding yet</strong><span>You can add guests later; they’ll be included in this event by default.</span></div> : visibleGuests.length === 0 ? <div className={styles.emptyGuests}><strong>No matching guests</strong><span>Try another name or family group.</span></div> : <div className={styles.guestList}>
          {visibleGuests.map((guest) => <label className={styles.guestRow} key={guest.id}>
            <input type="checkbox" checked={guest.included} disabled={busyGuestId === guest.id || guestLoading} onChange={() => void toggleGuest(guest)} />
            <span className={styles.guestIdentity}><strong>{guest.fullName}</strong><small>{guest.group?.name || "Ungrouped"} · {guest.partySize} {guest.partySize === 1 ? "person" : "people"}</small></span>
            {busyGuestId === guest.id && <span className={styles.savingLabel}>Saving…</span>}
          </label>)}
        </div>}
        <footer className={styles.formActions}><button className={styles.secondaryButton} type="button" onClick={() => setManageEvent(null)} disabled={!!busyGuestId}>Done</button></footer>
      </section>
    </div>}
  </section>;
}
