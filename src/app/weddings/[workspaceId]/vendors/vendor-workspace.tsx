"use client";

import { FormEvent, useCallback, useEffect, useMemo, useState } from "react";
import { vendorCategories, vendorStatuses, type VendorCategory, type VendorBookingStatus } from "@/lib/vendor-options";
import styles from "./vendors.module.css";

type LinkedExpense = { id: string; title: string; actualAmount: string | null; amountPaid: string; paymentStatus: string };
type Vendor = { id: string; vendorId: string | null; name: string; category: VendorCategory; city: string | null; description: string | null; contactEmail: string | null; phone: string | null; website: string | null; portfolioUrl: string | null; status: VendorBookingStatus; favorite: boolean; quotedPrice: string | null; finalPrice: string | null; notes: string | null; expenses: LinkedExpense[] };
type DirectoryVendor = Omit<Vendor, "vendorId" | "status" | "favorite" | "quotedPrice" | "finalPrice" | "notes" | "expenses"> & { startingPrice: string | null; currency: string };
type VendorForm = { name: string; category: VendorCategory; city: string; description: string; contactEmail: string; phone: string; website: string; portfolioUrl: string; status: VendorBookingStatus; favorite: boolean; quotedPrice: string; finalPrice: string; notes: string };
type ExpenseForm = { title: string; estimatedAmount: string; actualAmount: string; amountPaid: string; paymentStatus: "PENDING" | "PARTIALLY_PAID" | "PAID"; paymentDate: string; notes: string };
type Dialog = { kind: "vendor"; vendor?: Vendor } | { kind: "profile"; vendor: DirectoryVendor } | { kind: "expense"; vendor: Vendor } | null;
const emptyVendor: VendorForm = { name: "", category: "OTHER", city: "", description: "", contactEmail: "", phone: "", website: "", portfolioUrl: "", status: "SHORTLISTED", favorite: false, quotedPrice: "", finalPrice: "", notes: "" };
const categoryLabel = (category: VendorCategory) => vendorCategories.find((item) => item.value === category)?.label || "Other";
const statusLabel = (status: VendorBookingStatus) => vendorStatuses.find((item) => item.value === status)?.label || status;
const toForm = (vendor: Vendor): VendorForm => ({ name: vendor.name, category: vendor.category, city: vendor.city || "", description: vendor.description || "", contactEmail: vendor.contactEmail || "", phone: vendor.phone || "", website: vendor.website || "", portfolioUrl: vendor.portfolioUrl || "", status: vendor.status, favorite: vendor.favorite, quotedPrice: vendor.quotedPrice || "", finalPrice: vendor.finalPrice || "", notes: vendor.notes || "" });
function safeUrl(value: string | null) {
  if (!value) return null;
  try { const url = new URL(value); return url.protocol === "https:" || url.protocol === "http:" ? url.href : null; } catch { return null; }
}
async function json(response: Response) {
  const result = await response.json().catch(() => null);
  if (!response.ok) throw new Error(result?.error?.message || "Something went wrong. Please try again.");
  return result;
}

export default function VendorWorkspace({ workspaceId, currency }: { workspaceId: string; currency: string }) {
  const root = `/api/v1/workspaces/${encodeURIComponent(workspaceId)}/vendors`;
  const [tab, setTab] = useState<"shortlist" | "directory">("shortlist");
  const [vendors, setVendors] = useState<Vendor[]>([]);
  const [directory, setDirectory] = useState<DirectoryVendor[]>([]);
  const [directoryMeta, setDirectoryMeta] = useState({ page: 1, totalPages: 0, total: 0 });
  const [loading, setLoading] = useState(true);
  const [directoryLoading, setDirectoryLoading] = useState(false);
  const [error, setError] = useState("");
  const [directoryError, setDirectoryError] = useState("");
  const [actionError, setActionError] = useState("");
  const [notice, setNotice] = useState("");
  const [noticeError, setNoticeError] = useState(false);
  const [busy, setBusy] = useState(false);
  const [dialog, setDialog] = useState<Dialog>(null);
  const [form, setForm] = useState<VendorForm>(emptyVendor);
  const [expense, setExpense] = useState<ExpenseForm>({ title: "", estimatedAmount: "", actualAmount: "", amountPaid: "0", paymentStatus: "PENDING", paymentDate: "", notes: "" });
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("all");
  const [status, setStatus] = useState("all");
  const [favorites, setFavorites] = useState(false);
  const [directoryDraft, setDirectoryDraft] = useState({ q: "", city: "", category: "all", maxPrice: "" });
  const [directoryFilters, setDirectoryFilters] = useState(directoryDraft);
  const [directoryPage, setDirectoryPage] = useState(1);

  const loadShortlist = useCallback(async () => {
    setError("");
    try { const result = await json(await fetch(root, { cache: "no-store" })); setVendors(result.data); }
    catch (cause) { setError(cause instanceof Error ? cause.message : "We couldn't load your shortlist."); }
    finally { setLoading(false); }
  }, [root]);
  const loadDirectory = useCallback(async () => {
    setDirectoryLoading(true); setDirectoryError("");
    const params = new URLSearchParams({ ...directoryFilters, currency, page: String(directoryPage) });
    try { const result = await json(await fetch(`/api/v1/vendors?${params}`, { cache: "no-store" })); setDirectory(result.data); setDirectoryMeta(result.meta); }
    catch (cause) { setDirectoryError(cause instanceof Error ? cause.message : "We couldn't load the directory."); }
    finally { setDirectoryLoading(false); }
  }, [directoryFilters, directoryPage, currency]);
  useEffect(() => { const timer = window.setTimeout(() => void loadShortlist(), 0); return () => window.clearTimeout(timer); }, [loadShortlist]);
  useEffect(() => { if (tab !== "directory") return; const timer = window.setTimeout(() => void loadDirectory(), 0); return () => window.clearTimeout(timer); }, [tab, loadDirectory]);
  useEffect(() => { if (!notice) return; const timer = window.setTimeout(() => setNotice(""), 3500); return () => window.clearTimeout(timer); }, [notice]);

  const visible = useMemo(() => vendors.filter((vendor) => (!query || `${vendor.name} ${vendor.city || ""}`.toLowerCase().includes(query.toLowerCase())) && (category === "all" || vendor.category === category) && (status === "all" || vendor.status === status) && (!favorites || vendor.favorite)), [vendors, query, category, status, favorites]);
  const money = (value: string | null, unit = currency) => value === null || value === "" ? "Not set" : new Intl.NumberFormat("en-IN", { style: "currency", currency: unit, maximumFractionDigits: 2 }).format(Number(value));
  const booked = vendors.filter((vendor) => vendor.status === "BOOKED").length;
  const linked = vendors.reduce((total, vendor) => total + vendor.expenses.length, 0);

  function openVendor(vendor?: Vendor) { setActionError(""); setForm(vendor ? toForm(vendor) : emptyVendor); setDialog({ kind: "vendor", vendor }); }
  function openExpense(vendor: Vendor) {
    setActionError("");
    setExpense({ title: `${vendor.name} expense`.slice(0, 140), estimatedAmount: vendor.quotedPrice || "", actualAmount: vendor.finalPrice || "", amountPaid: "0", paymentStatus: "PENDING", paymentDate: "", notes: "" });
    setDialog({ kind: "expense", vendor });
  }
  async function saveVendor(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); if (dialog?.kind !== "vendor") return;
    setBusy(true); setActionError(""); setNoticeError(false);
    try {
      await json(await fetch(dialog.vendor ? `${root}/${encodeURIComponent(dialog.vendor.id)}` : root, { method: dialog.vendor ? "PATCH" : "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...form, quotedPrice: form.quotedPrice || null, finalPrice: form.finalPrice || null }) }));
      await loadShortlist(); setDialog(null); setNotice(dialog.vendor ? "Vendor updated." : "Vendor added to your shortlist.");
    } catch (cause) { setActionError(cause instanceof Error ? cause.message : "We couldn't save this vendor."); }
    finally { setBusy(false); }
  }
  async function shortlist(vendor: DirectoryVendor) {
    setBusy(true); setActionError(""); setNoticeError(false);
    try { await json(await fetch(root, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ vendorId: vendor.id }) })); await loadShortlist(); setDialog(null); setNotice("Vendor added to your shortlist."); }
    catch (cause) { const message = cause instanceof Error ? cause.message : "We couldn't shortlist this vendor."; setActionError(message); setNoticeError(true); setNotice(message); }
    finally { setBusy(false); }
  }
  async function toggleFavorite(vendor: Vendor) {
    setBusy(true); setNotice(""); setNoticeError(false);
    try { await json(await fetch(`${root}/${encodeURIComponent(vendor.id)}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...toForm(vendor), favorite: !vendor.favorite, quotedPrice: vendor.quotedPrice, finalPrice: vendor.finalPrice }) })); await loadShortlist(); setNotice(vendor.favorite ? "Removed from favourites." : "Added to favourites."); }
    catch (cause) { setNoticeError(true); setNotice(cause instanceof Error ? cause.message : "We couldn't update this vendor."); }
    finally { setBusy(false); }
  }
  async function archive(vendor: Vendor) {
    if (!window.confirm(`Remove ${vendor.name} from the shortlist? Linked expenses will remain in your budget.`)) return;
    setBusy(true); setNoticeError(false);
    try { const response = await fetch(`${root}/${encodeURIComponent(vendor.id)}`, { method: "DELETE" }); if (response.status !== 204) await json(response); await loadShortlist(); setNotice("Vendor removed from shortlist."); }
    catch (cause) { setNoticeError(true); setNotice(cause instanceof Error ? cause.message : "We couldn't remove this vendor."); }
    finally { setBusy(false); }
  }
  async function saveExpense(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); if (dialog?.kind !== "expense") return;
    setBusy(true); setActionError(""); setNoticeError(false);
    const mapped = vendorCategories.find((item) => item.value === dialog.vendor.category)?.expenseCategory || "MISCELLANEOUS";
    try {
      await json(await fetch(`${root}/${encodeURIComponent(dialog.vendor.id)}/expenses`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...expense, category: mapped, estimatedAmount: expense.estimatedAmount || null, actualAmount: expense.actualAmount || null, amountPaid: expense.amountPaid || "0", paymentDate: expense.paymentDate || null, description: null, notes: expense.notes || null }) }));
      await loadShortlist(); setDialog(null); setNotice("Expense linked to this vendor and added to the budget.");
    } catch (cause) { setActionError(cause instanceof Error ? cause.message : "We couldn't record this expense."); }
    finally { setBusy(false); }
  }
  const alreadyShortlisted = (id: string) => vendors.some((vendor) => vendor.vendorId === id);

  return <section className={styles.page} aria-labelledby="vendors-title">
    <header className={styles.pageHeader}><div><p className={styles.eyebrow}>WEDDING PARTNERS</p><h1 id="vendors-title">Vendors</h1><p className={styles.subtitle}>Shortlist your service providers and track booking conversations.</p></div><button className={styles.primary} type="button" onClick={() => openVendor()}>＋ Add vendor</button></header>
    <div className={styles.summary}><span><strong>{vendors.length}</strong> shortlisted</span><span><strong>{booked}</strong> booked</span><span><strong>{vendors.filter((vendor) => vendor.favorite).length}</strong> favourites</span><span><strong>{linked}</strong> linked expenses</span></div>
    <div className={styles.tabs} role="tablist" aria-label="Vendor sections"><button role="tab" aria-selected={tab === "shortlist"} className={tab === "shortlist" ? styles.active : ""} onClick={() => setTab("shortlist")}>Wedding shortlist</button><button role="tab" aria-selected={tab === "directory"} className={tab === "directory" ? styles.active : ""} onClick={() => setTab("directory")}>Vendor directory</button></div>
    {notice && <p className={noticeError ? styles.error : styles.notice} role={noticeError ? "alert" : "status"}>{notice}</p>}
    {tab === "shortlist" ? <div role="tabpanel" className={styles.content}>
      <div className={styles.filters}><input type="search" aria-label="Search shortlist" placeholder="Search name or city" value={query} onChange={(event) => setQuery(event.target.value)} /><select aria-label="Filter category" value={category} onChange={(event) => setCategory(event.target.value)}><option value="all">All categories</option>{vendorCategories.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}</select><select aria-label="Filter booking status" value={status} onChange={(event) => setStatus(event.target.value)}><option value="all">All statuses</option>{vendorStatuses.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}</select><label className={styles.favoriteFilter}><input type="checkbox" checked={favorites} onChange={(event) => setFavorites(event.target.checked)} /> Favourites</label></div>
      {error ? <div className={styles.empty} role="alert"><strong>Shortlist couldn’t load</strong><p>{error}</p><button className={styles.secondary} onClick={() => { setLoading(true); void loadShortlist(); }}>Try again</button></div> : loading ? <div className={styles.empty} role="status"><strong>Loading your shortlist…</strong></div> : visible.length ? <div className={styles.cards}>{visible.map((vendor) => <article className={styles.card} key={vendor.id}>
        <div className={styles.cardTop}><span className={styles.categoryTag}>{categoryLabel(vendor.category)}</span><button className={`${styles.star} ${vendor.favorite ? styles.starred : ""}`} aria-label={vendor.favorite ? `Remove ${vendor.name} from favourites` : `Favourite ${vendor.name}`} disabled={busy} onClick={() => void toggleFavorite(vendor)}>{vendor.favorite ? "★" : "☆"}</button></div>
        <h2>{vendor.name}</h2><p className={styles.location}>{vendor.city || "Location not added"}</p>{vendor.description && <p className={styles.description}>{vendor.description}</p>}
        <div className={styles.cardFacts}><span>Booking <strong className={styles.status}>{statusLabel(vendor.status)}</strong></span><span>Quote <strong>{money(vendor.quotedPrice)}</strong></span><span>Final <strong>{money(vendor.finalPrice)}</strong></span></div>
        <ContactLinks vendor={vendor} />
        {vendor.expenses.length > 0 && <p className={styles.linked}>{vendor.expenses.length} linked {vendor.expenses.length === 1 ? "expense" : "expenses"} · <a href={`/weddings/${encodeURIComponent(workspaceId)}/budget`}>Open budget →</a></p>}
        <div className={styles.cardActions}><button className={styles.secondary} disabled={busy} onClick={() => openVendor(vendor)}>Edit</button><button className={styles.secondary} disabled={busy} onClick={() => openExpense(vendor)}>Record expense</button><button className={styles.remove} disabled={busy} onClick={() => void archive(vendor)}>Remove</button></div>
      </article>)}</div> : <div className={styles.empty}><span className={styles.emptyIcon}>✳</span><strong>{vendors.length ? "No vendors match these filters" : "Your shortlist starts here"}</strong><p>{vendors.length ? "Try another search or clear your filters." : "Add a vendor you know, or browse published directory profiles."}</p>{vendors.length ? <button className={styles.secondary} onClick={() => { setQuery(""); setCategory("all"); setStatus("all"); setFavorites(false); }}>Clear filters</button> : <div className={styles.emptyActions}><button className={styles.primary} onClick={() => openVendor()}>＋ Add vendor</button><button className={styles.secondary} onClick={() => setTab("directory")}>Browse directory</button></div>}</div>}
    </div> : <div role="tabpanel" className={styles.content}>
      <form className={styles.filters} onSubmit={(event) => { event.preventDefault(); setDirectoryPage(1); setDirectoryFilters({ ...directoryDraft }); }}><input aria-label="Search directory" placeholder="Search vendors" value={directoryDraft.q} onChange={(event) => setDirectoryDraft({ ...directoryDraft, q: event.target.value })} /><input aria-label="City" placeholder="City" value={directoryDraft.city} onChange={(event) => setDirectoryDraft({ ...directoryDraft, city: event.target.value })} /><select aria-label="Directory category" value={directoryDraft.category} onChange={(event) => setDirectoryDraft({ ...directoryDraft, category: event.target.value })}><option value="all">All categories</option>{vendorCategories.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}</select><input type="number" min="0" step="0.01" aria-label={`Maximum starting price in ${currency}`} placeholder={`Max price (${currency})`} value={directoryDraft.maxPrice} onChange={(event) => setDirectoryDraft({ ...directoryDraft, maxPrice: event.target.value })} /><button className={styles.secondary} type="submit">Search</button></form>
      {directoryError ? <div className={styles.empty} role="alert"><strong>Directory couldn’t load</strong><p>{directoryError}</p><button className={styles.secondary} onClick={() => void loadDirectory()}>Try again</button></div> : directoryLoading ? <div className={styles.empty} role="status"><strong>Loading directory profiles…</strong></div> : directory.length ? <><div className={styles.cards}>{directory.map((vendor) => <article className={styles.card} key={vendor.id}><span className={styles.categoryTag}>{categoryLabel(vendor.category)}</span><h2>{vendor.name}</h2><p className={styles.location}>{vendor.city || "Location not listed"}</p>{vendor.description && <p className={styles.description}>{vendor.description}</p>}<div className={styles.cardFacts}><span>Starting price <strong>{money(vendor.startingPrice, vendor.currency)}</strong></span></div><div className={styles.cardActions}><button className={styles.secondary} onClick={() => { setActionError(""); setDialog({ kind: "profile", vendor }); }}>View profile</button><button className={styles.primary} disabled={busy || alreadyShortlisted(vendor.id)} onClick={() => void shortlist(vendor)}>{alreadyShortlisted(vendor.id) ? "Shortlisted" : "Shortlist"}</button></div></article>)}</div>{directoryMeta.totalPages > 1 && <div className={styles.pagination}><button className={styles.secondary} disabled={directoryPage <= 1} onClick={() => setDirectoryPage(directoryPage - 1)}>Previous</button><span>Page {directoryPage} of {directoryMeta.totalPages}</span><button className={styles.secondary} disabled={directoryPage >= directoryMeta.totalPages} onClick={() => setDirectoryPage(directoryPage + 1)}>Next</button></div>}</> : <div className={styles.empty}><span className={styles.emptyIcon}>✳</span><strong>{Object.values(directoryFilters).some((value) => value && value !== "all") ? "No matching profiles" : "No published profiles yet"}</strong><p>Published profiles will appear here when available. You can add your own vendor privately now.</p><button className={styles.primary} onClick={() => openVendor()}>＋ Add vendor</button></div>}
    </div>}
    {dialog && <div className={styles.backdrop} onMouseDown={(event) => { if (event.target === event.currentTarget && !busy) setDialog(null); }}><section className={styles.modal} role="dialog" aria-modal="true" aria-labelledby="vendor-dialog-title"><header className={styles.modalHeader}><div><p className={styles.eyebrow}>{dialog.kind === "expense" ? "BUDGET LINK" : "VENDOR DETAILS"}</p><h2 id="vendor-dialog-title">{dialog.kind === "vendor" ? dialog.vendor ? "Edit vendor" : "Add a vendor" : dialog.kind === "expense" ? "Record vendor expense" : dialog.vendor.name}</h2></div><button className={styles.close} aria-label="Close dialog" disabled={busy} onClick={() => setDialog(null)}>×</button></header>
      {dialog.kind === "vendor" ? <form className={styles.form} onSubmit={saveVendor}>
        <label>Vendor name<input autoFocus required maxLength={140} value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} placeholder="Business or contact name" /></label>
        <div className={styles.formGrid}><label>Category<select value={form.category} onChange={(event) => setForm({ ...form, category: event.target.value as VendorCategory })}>{vendorCategories.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}</select></label><label>City<input maxLength={120} value={form.city} onChange={(event) => setForm({ ...form, city: event.target.value })} placeholder="e.g. Jaipur" /></label></div>
        <div className={styles.formGrid}><label>Contact email<input type="email" value={form.contactEmail} onChange={(event) => setForm({ ...form, contactEmail: event.target.value })} /></label><label>Phone<input type="tel" maxLength={32} value={form.phone} onChange={(event) => setForm({ ...form, phone: event.target.value })} /></label></div>
        <div className={styles.formGrid}><label>Website URL<input type="url" value={form.website} onChange={(event) => setForm({ ...form, website: event.target.value })} placeholder="https://" /></label><label>Portfolio URL<input type="url" value={form.portfolioUrl} onChange={(event) => setForm({ ...form, portfolioUrl: event.target.value })} placeholder="https://" /></label></div>
        <label>Description<textarea rows={2} maxLength={2000} value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} /></label>
        <div className={styles.formGrid}><label>Booking status<select value={form.status} onChange={(event) => setForm({ ...form, status: event.target.value as VendorBookingStatus })}>{vendorStatuses.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}</select></label><label>Quoted price ({currency})<input type="number" min="0" step="0.01" value={form.quotedPrice} onChange={(event) => setForm({ ...form, quotedPrice: event.target.value })} /></label></div>
        <label>Final price ({currency})<input type="number" min="0" step="0.01" value={form.finalPrice} onChange={(event) => setForm({ ...form, finalPrice: event.target.value })} /></label>
        <label>Private notes<textarea rows={2} maxLength={2000} value={form.notes} onChange={(event) => setForm({ ...form, notes: event.target.value })} /></label><label className={styles.favoriteFilter}><input type="checkbox" checked={form.favorite} onChange={(event) => setForm({ ...form, favorite: event.target.checked })} /> Mark as favourite</label>
        {actionError && <p className={styles.error} role="alert">{actionError}</p>}<footer className={styles.formActions}><button type="button" className={styles.secondary} disabled={busy} onClick={() => setDialog(null)}>Cancel</button><button type="submit" className={styles.primary} disabled={busy}>{busy ? "Saving…" : "Save vendor"}</button></footer>
      </form> : dialog.kind === "profile" ? <div className={styles.form}><p className={styles.location}>{categoryLabel(dialog.vendor.category)} · {dialog.vendor.city}</p><p>{dialog.vendor.description || "No description provided."}</p><p>Starting price: <strong>{money(dialog.vendor.startingPrice, dialog.vendor.currency)}</strong></p><ContactLinks vendor={dialog.vendor} />{actionError && <p className={styles.error} role="alert">{actionError}</p>}<footer className={styles.formActions}><button className={styles.secondary} onClick={() => setDialog(null)}>Close</button><button className={styles.primary} disabled={busy || alreadyShortlisted(dialog.vendor.id)} onClick={() => void shortlist(dialog.vendor)}>{alreadyShortlisted(dialog.vendor.id) ? "Shortlisted" : "Shortlist vendor"}</button></footer></div> : <form className={styles.form} onSubmit={saveExpense}>
        <p className={styles.location}>Linked to {dialog.vendor.name}. This creates a budget expense.</p><label>Expense name<input autoFocus required maxLength={140} value={expense.title} onChange={(event) => setExpense({ ...expense, title: event.target.value })} /></label>
        <div className={styles.formGrid}><label>Estimated ({currency})<input type="number" min="0" step="0.01" value={expense.estimatedAmount} onChange={(event) => setExpense({ ...expense, estimatedAmount: event.target.value })} /></label><label>Actual ({currency})<input type="number" min="0" step="0.01" value={expense.actualAmount} onChange={(event) => setExpense({ ...expense, actualAmount: event.target.value, amountPaid: expense.paymentStatus === "PAID" ? event.target.value : expense.amountPaid })} /></label></div>
        <div className={styles.formGrid}><label>Payment status<select value={expense.paymentStatus} onChange={(event) => { const paymentStatus = event.target.value as ExpenseForm["paymentStatus"]; setExpense({ ...expense, paymentStatus, amountPaid: paymentStatus === "PAID" ? expense.actualAmount : paymentStatus === "PENDING" ? "0" : expense.amountPaid }); }}><option value="PENDING">Pending</option><option value="PARTIALLY_PAID">Partially paid</option><option value="PAID">Paid</option></select></label><label>Amount paid ({currency})<input type="number" min="0" step="0.01" disabled={expense.paymentStatus !== "PARTIALLY_PAID"} value={expense.amountPaid} onChange={(event) => setExpense({ ...expense, amountPaid: event.target.value })} /></label></div>
        <label>Payment date<input type="date" value={expense.paymentDate} onChange={(event) => setExpense({ ...expense, paymentDate: event.target.value })} /></label><label>Notes<textarea rows={2} maxLength={2000} value={expense.notes} onChange={(event) => setExpense({ ...expense, notes: event.target.value })} /></label>
        {actionError && <p className={styles.error} role="alert">{actionError}</p>}<footer className={styles.formActions}><button type="button" className={styles.secondary} disabled={busy} onClick={() => setDialog(null)}>Cancel</button><button type="submit" className={styles.primary} disabled={busy}>{busy ? "Saving…" : "Record expense"}</button></footer>
      </form>}
    </section></div>}
  </section>;
}

function ContactLinks({ vendor }: { vendor: Pick<Vendor, "contactEmail" | "phone" | "website" | "portfolioUrl"> }) {
  const website = safeUrl(vendor.website); const portfolio = safeUrl(vendor.portfolioUrl);
  return <div className={styles.contactLinks}>{vendor.contactEmail && <a href={`mailto:${encodeURIComponent(vendor.contactEmail)}`}>Email</a>}{vendor.phone && <a href={`tel:${encodeURIComponent(vendor.phone)}`}>Call</a>}{website && <a href={website} target="_blank" rel="noreferrer">Website ↗</a>}{portfolio && <a href={portfolio} target="_blank" rel="noreferrer">Portfolio ↗</a>}</div>;
}
