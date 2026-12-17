"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { NavIcon } from "../workspace-shell";
import styles from "./guests.module.css";

type Group = { id: string; name: string };
type Guest = { id: string; fullName: string; email: string | null; phone: string | null; side: "BRIDE" | "GROOM" | "BOTH" | "UNASSIGNED"; partySize: number; notes: string | null; group: Group | null; rsvp: { status: "PENDING" | "ACCEPTED" | "DECLINED"; additionalGuestCount: number } | null; invitationDeliveries: { status: "PENDING" | "SENT" | "FAILED"; email: string; createdAt: string; sentAt: string | null; failureReason: string | null }[] };
type GuestInput = { fullName: string; email: string; phone: string; side: Guest["side"]; partySize: number; notes: string; groupId: string };
const blank: GuestInput = { fullName: "", email: "", phone: "", side: "UNASSIGNED", partySize: 1, notes: "", groupId: "" };
const sideLabel: Record<Guest["side"], string> = { BRIDE: "Bride’s side", GROOM: "Groom’s side", BOTH: "Both sides", UNASSIGNED: "Not assigned" };

export default function GuestDirectory({ workspaceId, couple }: { workspaceId: string; couple: string }) {
  const [guests, setGuests] = useState<Guest[]>([]);
  const [groups, setGroups] = useState<Group[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [query, setQuery] = useState("");
  const [groupFilter, setGroupFilter] = useState("all");
  const [sideFilter, setSideFilter] = useState("all");
  const [rsvpFilter, setRsvpFilter] = useState("all");
  const [dialog, setDialog] = useState<"add" | "edit" | null>(null);
  const [editing, setEditing] = useState<Guest | null>(null);
  const [form, setForm] = useState<GuestInput>(blank);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");
  const [toast, setToast] = useState("");
  const [groupName, setGroupName] = useState("");
  const [groupError, setGroupError] = useState("");
  const [groupSaving, setGroupSaving] = useState(false);
  const [showGroupForm, setShowGroupForm] = useState(false);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [sendConfirm, setSendConfirm] = useState(false);
  const [sendError, setSendError] = useState("");
  const [sending, setSending] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const api = `/api/v1/workspaces/${encodeURIComponent(workspaceId)}/guests`;

  const load = useCallback(async (showLoading = true) => {
    if (showLoading) setLoading(true);
    try {
      const response = await fetch(api, { cache: "no-store" });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error?.message || "We couldn't load your guests.");
      setLoadError("");
      setGuests(result.data.guests); setGroups(result.data.groups);
    } catch (error) { setLoadError(error instanceof Error ? error.message : "We couldn't load your guests."); }
    finally { setLoading(false); }
  }, [api]);
  useEffect(() => {
    const timer = window.setTimeout(() => { void load(false); }, 0);
    return () => window.clearTimeout(timer);
  }, [load]);
  useEffect(() => { if (!toast) return; const timer = window.setTimeout(() => setToast(""), 3200); return () => window.clearTimeout(timer); }, [toast]);

  const filtered = useMemo(() => guests.filter((guest) => {
    const text = `${guest.fullName} ${guest.email || ""} ${guest.phone || ""}`.toLocaleLowerCase();
    return (!query || text.includes(query.toLocaleLowerCase())) && (groupFilter === "all" || guest.group?.id === groupFilter || (groupFilter === "ungrouped" && !guest.group)) && (sideFilter === "all" || guest.side === sideFilter) && (rsvpFilter === "all" || guest.rsvp?.status === rsvpFilter);
  }), [guests, query, groupFilter, sideFilter, rsvpFilter]);
  const totals = useMemo(() => ({ guests: guests.length, people: guests.reduce((sum, guest) => sum + guest.partySize, 0), accepted: guests.filter((guest) => guest.rsvp?.status === "ACCEPTED").length, pending: guests.filter((guest) => !guest.rsvp || guest.rsvp.status === "PENDING").length }), [guests]);
  const selectedGuests = guests.filter((guest) => selectedIds.includes(guest.id) && guest.email);
  const selectableFiltered = filtered.filter((guest) => guest.email);
  const allFilteredSelected = selectableFiltered.length > 0 && selectableFiltered.every((guest) => selectedIds.includes(guest.id));

  function openAdd() { setEditing(null); setForm(blank); setFormError(""); setDialog("add"); }
  function openEdit(guest: Guest) { setEditing(guest); setForm({ fullName: guest.fullName, email: guest.email || "", phone: guest.phone || "", side: guest.side, partySize: guest.partySize, notes: guest.notes || "", groupId: guest.group?.id || "" }); setFormError(""); setDialog("edit"); }
  async function saveGuest(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); setSaving(true); setFormError("");
    try {
      const response = await fetch(editing ? `${api}/${encodeURIComponent(editing.id)}` : api, { method: editing ? "PATCH" : "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(form) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error?.message || "We couldn't save this guest.");
      if (editing) { setGuests((current) => current.map((guest) => guest.id === editing.id ? result.data : guest)); if (!result.data.email) setSelectedIds((current) => current.filter((id) => id !== editing.id)); } else setGuests((current) => [...current, result.data].sort((a, b) => a.fullName.localeCompare(b.fullName)));
      setDialog(null); setToast(editing ? "Guest details updated." : "Guest added to your list.");
    } catch (error) { setFormError(error instanceof Error ? error.message : "We couldn't save this guest."); }
    finally { setSaving(false); }
  }
  async function archiveGuest(guest: Guest) {
    if (!window.confirm(`Remove ${guest.fullName} from the active guest list? You can’t undo this here.`)) return;
    try {
      const response = await fetch(`${api}/${encodeURIComponent(guest.id)}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "archive" }) });
      const result = await response.json(); if (!response.ok) throw new Error(result.error?.message || "We couldn't archive this guest.");
      setGuests((current) => current.filter((item) => item.id !== guest.id)); setSelectedIds((current) => current.filter((id) => id !== guest.id)); setToast("Guest removed from the active list.");
    } catch (error) { setToast(error instanceof Error ? error.message : "We couldn't archive this guest."); }
  }
  async function createGroup(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); setGroupSaving(true); setGroupError("");
    try {
      const response = await fetch(`/api/v1/workspaces/${encodeURIComponent(workspaceId)}/guest-groups`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name: groupName }) });
      const result = await response.json(); if (!response.ok) throw new Error(result.error?.message || "We couldn't create the group.");
      setGroups((current) => [...current, result.data].sort((a, b) => a.name.localeCompare(b.name))); setForm((current) => ({ ...current, groupId: result.data.id })); setGroupName(""); setShowGroupForm(false); setToast("Guest group created.");
    } catch (error) { setGroupError(error instanceof Error ? error.message : "We couldn't create the group."); }
    finally { setGroupSaving(false); }
  }
  function toggleGuest(guestId: string) {
    setSelectedIds((current) => current.includes(guestId) ? current.filter((id) => id !== guestId) : current.length >= 25 ? current : [...current, guestId]);
    if (!selectedIds.includes(guestId) && selectedIds.length >= 25) setToast("Send invitations in batches of up to 25 guests.");
  }
  function toggleFiltered() {
    if (allFilteredSelected) setSelectedIds((current) => current.filter((id) => !selectableFiltered.some((guest) => guest.id === id)));
    else {
      const additional = selectableFiltered.filter((guest) => !selectedIds.includes(guest.id));
      if (selectedIds.length + additional.length > 25) setToast("Select up to 25 guests for each invitation batch.");
      setSelectedIds((current) => [...current, ...additional.map((guest) => guest.id)].slice(0, 25));
    }
  }
  async function sendInvitations() {
    setSending(true); setSendError("");
    try {
      const response = await fetch(`/api/v1/workspaces/${encodeURIComponent(workspaceId)}/invitations/send`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ guestIds: selectedGuests.map((guest) => guest.id) }) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error?.message || "We couldn't send these invitations.");
      const outcomes: { guestId: string; status: "SENT" | "FAILED" | "SKIPPED"; message: string }[] = result.data.results;
      const sent = outcomes.filter((item) => item.status === "SENT").length;
      const skipped = outcomes.filter((item) => item.status === "SKIPPED").length;
      const failed = outcomes.filter((item) => item.status === "FAILED").length;
      setSelectedIds(outcomes.filter((item) => item.status !== "SENT").map((item) => item.guestId));
      await load();
      setSendConfirm(false);
      setToast(`${sent} ${sent === 1 ? "invitation" : "invitations"} sent${failed ? ` · ${failed} failed` : ""}${skipped ? ` · ${skipped} skipped` : ""}.`);
    } catch (error) { setSendError(error instanceof Error ? error.message : "We couldn't send these invitations. Please try again."); }
    finally { setSending(false); }
  }
  function exportCsv() {
    const rows = [["Name", "Email", "Phone", "Group", "Side", "Party size", "RSVP", "Notes"], ...filtered.map((g) => [g.fullName, g.email || "", g.phone || "", g.group?.name || "", sideLabel[g.side], String(g.partySize), g.rsvp?.status || "PENDING", g.notes || ""])];
    const csv = rows.map((row) => row.map((cell) => `"${cell.replaceAll('"', '""')}"`).join(",")).join("\r\n");
    const url = URL.createObjectURL(new Blob(["\uFEFF", csv], { type: "text/csv;charset=utf-8" })); const link = document.createElement("a"); link.href = url; link.download = "wedora-guests.csv"; link.click(); URL.revokeObjectURL(url);
  }
  async function importCsv(file?: File) {
    if (!file) return;
    let imported = 0;
    setSaving(true);
    try {
      if (file.size > 5 * 1024 * 1024) throw new Error("Choose a CSV smaller than 5 MB.");
      const text = await file.text();
      const rows: string[][] = [];
      let row: string[] = [], cell = "", quoted = false;
      for (let i = 0; i < text.length; i++) {
        const char = text[i];
        if (char === '"' && quoted && text[i + 1] === '"') { cell += '"'; i++; }
        else if (char === '"') quoted = !quoted;
        else if (char === "," && !quoted) { row.push(cell); cell = ""; }
        else if ((char === "\n" || char === "\r") && !quoted) { if (char === "\r" && text[i + 1] === "\n") i++; row.push(cell); if (row.some((part) => part.trim())) rows.push(row); row = []; cell = ""; }
        else cell += char;
      }
      row.push(cell); if (row.some((part) => part.trim())) rows.push(row);
      if (rows.length < 2) throw new Error("This CSV has no guest rows to import.");
      if (quoted) throw new Error("This CSV has an unmatched quotation mark. Check the file and try again.");
      const headers = rows.shift()!.map((value) => value.trim().replace(/^\uFEFF/, "").toLowerCase().replace(/[_-]+/g, " "));
      const nameIndex = headers.findIndex((value) => ["name", "full name", "guest name"].includes(value));
      if (nameIndex < 0) throw new Error("Add a “Name” or “Full name” column to the CSV, then try again.");
      const index = (...names: string[]) => headers.findIndex((value) => names.includes(value));
      const emailIndex = index("email", "email address"), phoneIndex = index("phone", "phone number", "mobile");
      const groupIndex = index("group", "guest group"), sideIndex = index("side"), partyIndex = index("party size", "guests in party");
      let skipped = 0;
      for (const values of rows) {
        const name = values[nameIndex]?.trim(); if (!name) { skipped++; continue; }
        const rawSide = sideIndex < 0 ? "" : values[sideIndex]?.trim().toLowerCase();
        const side: Guest["side"] = ["bride", "bride's side", "bride’s side"].includes(rawSide) ? "BRIDE" : ["groom", "groom's side", "groom’s side"].includes(rawSide) ? "GROOM" : ["both", "both sides"].includes(rawSide) ? "BOTH" : "UNASSIGNED";
        const rawGroup = groupIndex < 0 ? "" : values[groupIndex]?.trim();
        const foundGroup = groups.find((group) => group.name.toLocaleLowerCase() === rawGroup.toLocaleLowerCase());
        const partyNumber = partyIndex < 0 ? 1 : Number(values[partyIndex]);
        const payload = { fullName: name, email: emailIndex < 0 ? "" : values[emailIndex]?.trim() || "", phone: phoneIndex < 0 ? "" : values[phoneIndex]?.trim() || "", side, partySize: Number.isInteger(partyNumber) && partyNumber >= 1 && partyNumber <= 20 ? partyNumber : 1, notes: "", groupId: foundGroup?.id || "" };
        const response = await fetch(api, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
        if (response.ok) imported++; else skipped++;
      }
      await load(); setToast(`${imported} ${imported === 1 ? "guest" : "guests"} imported${skipped ? ` · ${skipped} skipped (check names and email addresses)` : ""}.`);
    } catch (error) {
      if (imported) { await load(); setToast(`${imported} ${imported === 1 ? "guest was" : "guests were"} imported before an error. ${error instanceof Error ? error.message : "Try again."}`); }
      else setToast(error instanceof Error ? error.message : "We couldn't import this CSV.");
    }
    finally { setSaving(false); if (fileRef.current) fileRef.current.value = ""; }
  }

  return <div className={styles.page}>
    <div className={styles.headingRow}><div><p className={styles.kicker}>YOUR WEDDING · {couple.toUpperCase()}</p><h1>Guest list</h1><p className={styles.subtitle}>Keep everyone in one place as you plan your celebration.</p></div><button className={styles.primaryButton} type="button" onClick={openAdd}><span aria-hidden="true">＋</span> Add guest</button></div>
    <section className={styles.stats} aria-label="Guest list summary">
      <Stat label="Guests" value={totals.guests} icon="guests" /> <Stat label="Party size" value={totals.people} icon="team" /> <Stat label="Confirmed" value={totals.accepted} icon="tasks" /> <Stat label="Awaiting RSVP" value={totals.pending} icon="invitations" />
    </section>
    <section className={styles.directory} aria-labelledby="directory-title">
      <div className={styles.directoryHeading}><div><h2 id="directory-title">Your guests</h2><p>{loading ? "Loading your guest list…" : `${filtered.length} ${filtered.length === 1 ? "guest" : "guests"}${filtered.length !== guests.length ? ` · ${guests.length} total` : ""}`}</p></div><div className={styles.dataActions}><input ref={fileRef} className={styles.srOnly} type="file" accept=".csv,text/csv" onChange={(event) => void importCsv(event.target.files?.[0])} /><button type="button" className={styles.secondaryButton} onClick={() => fileRef.current?.click()}><span>↑</span> Import CSV</button><button type="button" className={styles.secondaryButton} onClick={exportCsv} disabled={!filtered.length}><span>↓</span> Export</button></div></div>
      {selectedIds.length > 0 && <div className={styles.selectionBar}><span><strong>{selectedGuests.length}</strong> selected {selectedIds.length !== selectedGuests.length && <small>· {selectedIds.length - selectedGuests.length} without email</small>}</span><button type="button" className={styles.sendButton} disabled={!selectedGuests.length || sending} onClick={() => { setSendError(""); setSendConfirm(true); }}>✉ Send invitations <span>({selectedGuests.length})</span></button><button type="button" className={styles.textButton} onClick={() => setSelectedIds([])}>Clear selection</button></div>}
      <div className={styles.toolbar}><label className={styles.search}><span aria-hidden="true">⌕</span><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search guests" aria-label="Search guests by name, email, or phone" /><kbd>⌘ K</kbd></label><label className={styles.filter}>Group<select value={groupFilter} onChange={(event) => setGroupFilter(event.target.value)}><option value="all">All groups</option><option value="ungrouped">No group</option>{groups.map((group) => <option key={group.id} value={group.id}>{group.name}</option>)}</select></label><label className={styles.filter}>Side<select value={sideFilter} onChange={(event) => setSideFilter(event.target.value)}><option value="all">All sides</option><option value="BRIDE">Bride’s side</option><option value="GROOM">Groom’s side</option><option value="BOTH">Both sides</option><option value="UNASSIGNED">Not assigned</option></select></label><label className={styles.filter}>RSVP<select value={rsvpFilter} onChange={(event) => setRsvpFilter(event.target.value)}><option value="all">All responses</option><option value="PENDING">Awaiting RSVP</option><option value="ACCEPTED">Confirmed</option><option value="DECLINED">Declined</option></select></label><button type="button" className={styles.groupButton} onClick={() => { setShowGroupForm(true); setGroupError(""); }}>＋ Group</button></div>
      {showGroupForm && <form className={styles.groupForm} onSubmit={createGroup}><label htmlFor="new-group">New guest group</label><input id="new-group" value={groupName} onChange={(event) => setGroupName(event.target.value)} maxLength={60} placeholder="e.g. Family, Friends" required /><button type="submit" className={styles.smallPrimary} disabled={groupSaving}>{groupSaving ? "Saving…" : "Create group"}</button><button type="button" className={styles.textButton} onClick={() => setShowGroupForm(false)}>Cancel</button>{groupError && <p role="alert">{groupError}</p>}</form>}
      {loadError ? <div className={styles.statusBox} role="alert"><strong>Guest list unavailable</strong><span>{loadError}</span><button type="button" className={styles.secondaryButton} onClick={() => void load()}>Try again</button></div> : loading ? <div className={styles.loadingRows} aria-label="Loading guests" aria-busy="true"><span/><span/><span/></div> : guests.length === 0 ? <div className={styles.empty}><span className={styles.emptyIcon}><NavIcon name="guests" /></span><h3>Your guest list starts here</h3><p>Add a guest to keep their contact details, party size, and RSVP status together. Contact details are optional until invitations are available.</p><button type="button" className={styles.primaryButton} onClick={openAdd}>＋ Add your first guest</button></div> : filtered.length === 0 ? <div className={styles.filteredEmpty}><h3>No guests match those filters</h3><p>Try a different search or clear a filter.</p><button type="button" className={styles.textButton} onClick={() => { setQuery(""); setGroupFilter("all"); setSideFilter("all"); setRsvpFilter("all"); }}>Clear filters</button></div> : <div className={styles.tableWrap}><label className={styles.mobileSelectAll}><input type="checkbox" checked={allFilteredSelected} onChange={toggleFiltered} aria-label="Select all filtered guests with an email address" /> Select all eligible guests</label><table><thead><tr><th scope="col"><input type="checkbox" checked={allFilteredSelected} onChange={toggleFiltered} aria-label="Select all filtered guests with an email address" /></th><th scope="col">Guest</th><th scope="col">Group</th><th scope="col">Side</th><th scope="col">Party</th><th scope="col">RSVP</th><th scope="col">Invitation</th><th scope="col"><span className={styles.srOnly}>Actions</span></th></tr></thead><tbody>{filtered.map((guest) => <tr key={guest.id}><td><input type="checkbox" checked={selectedIds.includes(guest.id)} disabled={!guest.email || sending} onChange={() => toggleGuest(guest.id)} aria-label={`Select ${guest.fullName} for an invitation`} /></td><td><div className={styles.guestCell}><span className={styles.avatar}>{guest.fullName.trim().slice(0, 1).toUpperCase()}</span><span><strong>{guest.fullName}</strong><small>{guest.email || guest.phone || "No contact details"}</small></span></div></td><td data-label="Group">{guest.group?.name || <span className={styles.muted}>—</span>}</td><td data-label="Side">{sideLabel[guest.side]}</td><td data-label="Party">{guest.partySize}</td><td data-label="RSVP"><span className={`${styles.rsvp} ${guest.rsvp?.status === "ACCEPTED" ? styles.accepted : guest.rsvp?.status === "DECLINED" ? styles.declined : ""}`}><i/> {guest.rsvp?.status === "ACCEPTED" ? "Confirmed" : guest.rsvp?.status === "DECLINED" ? "Declined" : "Awaiting"}</span></td><td data-label="Invitation"><InvitationStatus guest={guest} /></td><td><div className={styles.rowActions}><button type="button" onClick={() => openEdit(guest)} aria-label={`Edit ${guest.fullName}`}>Edit</button><button type="button" onClick={() => void archiveGuest(guest)} aria-label={`Remove ${guest.fullName}`}>Remove</button></div></td></tr>)}</tbody></table></div>}
      {!loading && !loadError && guests.length > 0 && <p className={styles.tableNote}>Guest RSVP links are ready to send. Event assignments will be available with event planning.</p>}
    </section>
    <p className={styles.privacy}>Guest details are private to the people invited to this wedding workspace.</p>
    {sendConfirm && <div className={styles.modalBackdrop} role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget && !sending) setSendConfirm(false); }}><section className={`${styles.modal} ${styles.sendModal}`} role="dialog" aria-modal="true" aria-labelledby="send-title"><div className={styles.modalHeader}><div><p className={styles.kicker}>PERSONAL WEDDING INVITATIONS</p><h2 id="send-title">Send {selectedGuests.length} {selectedGuests.length === 1 ? "invitation" : "invitations"}?</h2></div><button type="button" className={styles.closeButton} onClick={() => setSendConfirm(false)} disabled={sending} aria-label="Close invitation confirmation">×</button></div><p className={styles.sendIntro}>Each guest receives a personal RSVP link by email. Sending again replaces their previous link.</p><ul className={styles.recipientList}>{selectedGuests.map((guest) => <li key={guest.id}><span className={styles.avatar}>{guest.fullName.trim().slice(0, 1).toUpperCase()}</span><span><strong>{guest.fullName}</strong><small>{guest.email}</small></span></li>)}</ul>{sendError && <p className={styles.formError} role="alert">{sendError}</p>}<div className={styles.modalFooter}><button type="button" className={styles.secondaryButton} onClick={() => setSendConfirm(false)} disabled={sending}>Cancel</button><button type="button" className={styles.sendButton} onClick={() => void sendInvitations()} disabled={sending || !selectedGuests.length}>{sending ? "Sending emails…" : "Send invitations"}</button></div></section></div>}
    {dialog && <div className={styles.modalBackdrop} role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget && !saving) setDialog(null); }}><section className={styles.modal} role="dialog" aria-modal="true" aria-labelledby="guest-form-title"><div className={styles.modalHeader}><div><p className={styles.kicker}>{editing ? "GUEST DETAILS" : "YOUR GUEST LIST"}</p><h2 id="guest-form-title">{editing ? "Edit guest" : "Add a guest"}</h2></div><button type="button" className={styles.closeButton} onClick={() => setDialog(null)} aria-label="Close guest form">×</button></div><form onSubmit={saveGuest}><label className={styles.field}>Full name <span>*</span><input autoFocus value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} maxLength={120} required placeholder="Guest’s full name" /></label><div className={styles.formColumns}><label className={styles.field}>Email address <small>Optional</small><input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} maxLength={254} placeholder="name@example.com" /></label><label className={styles.field}>Phone number <small>Optional</small><input type="tel" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} maxLength={32} placeholder="+91 00000 00000" /></label></div><div className={styles.formColumns}><label className={styles.field}>Guest group<select value={form.groupId} onChange={(e) => setForm({ ...form, groupId: e.target.value })}><option value="">No group</option>{groups.map((group) => <option key={group.id} value={group.id}>{group.name}</option>)}</select></label><label className={styles.field}>Side<select value={form.side} onChange={(e) => setForm({ ...form, side: e.target.value as Guest["side"] })}><option value="UNASSIGNED">Not assigned</option><option value="BRIDE">Bride’s side</option><option value="GROOM">Groom’s side</option><option value="BOTH">Both sides</option></select></label></div><label className={styles.field}>Party size<input type="number" min={1} max={20} value={form.partySize} onChange={(e) => setForm({ ...form, partySize: Number(e.target.value) })} /><small>Include the guest and their accompanying party.</small></label><label className={styles.field}>Notes <small>Optional</small><textarea value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} maxLength={1000} rows={3} placeholder="Anything the planning team should know" /></label>{formError && <p className={styles.formError} role="alert">{formError}</p>}<div className={styles.modalFooter}><button type="button" className={styles.secondaryButton} onClick={() => setDialog(null)} disabled={saving}>Cancel</button><button type="submit" className={styles.primaryButton} disabled={saving}>{saving ? "Saving guest…" : editing ? "Save changes" : "Add guest"}</button></div></form></section></div>}
    {toast && <div className={styles.toast} role="status">{toast}</div>}
  </div>;
}

function Stat({ label, value, icon }: { label: string; value: number; icon: "guests" | "team" | "tasks" | "invitations" }) {
  return <article className={styles.stat}><span className={styles.statIcon}><NavIcon name={icon} /></span><span className={styles.statText}><small>{label}</small><strong>{value.toLocaleString()}</strong></span></article>;
}

function InvitationStatus({ guest }: { guest: Guest }) {
  const delivery = guest.invitationDeliveries?.[0];
  if (!guest.email) return <span className={styles.invitationPending}>Add email</span>;
  if (!delivery) return <span className={styles.invitationPending}>Not sent</span>;
  if (delivery.status === "SENT") return <span className={`${styles.invitationPending} ${styles.invitationSent}`} title={`Sent to ${delivery.email}`}>Sent</span>;
  if (delivery.status === "FAILED") return <span className={`${styles.invitationPending} ${styles.invitationFailed}`} title={delivery.failureReason || "Select this guest to retry"}>Failed · retry</span>;
  return <span className={styles.invitationPending}>Sending</span>;
}
